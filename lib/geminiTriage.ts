import { triageResultSchema, type TriageResult } from "./schemas";

const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string;
  };
}

interface GeminiResponseBody {
  candidates?: {
    content?: {
      parts?: { text?: string }[];
    };
  }[];
}

function buildTriagePrompt(assetName?: string): string {
  const assetContext = assetName ? `Asset: "${assetName}".` : "";
  return [
    "You are a campus facility maintenance triage assistant.",
    assetContext,
    "Analyze the provided voice audio or text report (which may be in any language).",
    "Return ONLY valid JSON with these exact keys:",
    '- "transcript": verbatim transcription in the original language',
    '- "language": ISO 639-1 two-letter language code (e.g. "en", "hi", "ta", "es")',
    '- "translated_text": clear English translation of the report',
    '- "title": concise English issue title (3 to 80 characters)',
    '- "category": one of "electrical", "plumbing", "structural", "equipment", "hygiene", "other"',
    '- "severity": one of "low", "medium", "critical" (use "critical" for fire, sparks, electric shock, gas/chemical/fume hazards, or flooding)',
  ]
    .filter(Boolean)
    .join("\n");
}

function normalizeMimeType(rawMime: string): string {
  const base = rawMime.split(";")[0]?.trim().toLowerCase();
  if (!base) return "audio/webm";
  if (base === "video/webm") return "audio/webm";
  return base;
}

/**
 * Calls Gemini API in a single request to transcribe, translate, and classify
 * an in-memory audio buffer or text report, validating output with Zod.
 */
export async function runGeminiTriage(params: {
  audioBuffer?: Buffer;
  audioMimeType?: string;
  text?: string;
  assetName?: string;
}): Promise<TriageResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const parts: GeminiPart[] = [{ text: buildTriagePrompt(params.assetName) }];

  if (params.audioBuffer && params.audioMimeType) {
    parts.push({
      inlineData: {
        mimeType: normalizeMimeType(params.audioMimeType),
        data: params.audioBuffer.toString("base64"),
      },
    });
  } else if (params.text) {
    parts.push({ text: `Reporter text:\n${params.text}` });
  } else {
    throw new Error("Either audio or text is required for triage.");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned status ${response.status}`);
  }

  const data = (await response.json()) as GeminiResponseBody;
  const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawJson) {
    throw new Error("Gemini API returned an empty response.");
  }

  const parsedJson: unknown = JSON.parse(rawJson);
  const validated = triageResultSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error("Gemini output failed schema validation.");
  }

  return validated.data;
}
