import { NextResponse } from "next/server";
import { classifyTextFallback } from "@/lib/fallbackClassifier";
import { runGeminiTriage } from "@/lib/geminiTriage";
import { getClientIp, triageRateLimiter } from "@/lib/rateLimit";
import { triageTextInputSchema } from "@/lib/schemas";

const MAX_AUDIO_BYTES = 1024 * 1024; // 1 MB limit
const MAX_MULTIPART_BYTES = 1310720; // 1.25 MB total request limit (audio + form overhead)

function isAllowedAudioMime(mime: string): boolean {
  const base = mime.split(";")[0]?.trim().toLowerCase() ?? "";
  return base.startsWith("audio/") || base === "video/webm";
}

export async function POST(request: Request) {
  const rate = triageRateLimiter.check(getClientIp(request));
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many AI triage requests. Please wait ${rate.retryAfterSeconds}s and try again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_MULTIPART_BYTES) {
      return NextResponse.json(
        { error: "Request payload exceeds the 1 MB audio upload limit." },
        { status: 413 },
      );
    }
  }

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid multipart form data." },
        { status: 400 },
      );
    }

    const audioEntry = formData.get("audio");
    const rawText = formData.get("text");
    const rawAssetName = formData.get("assetName");
    const text = typeof rawText === "string" ? rawText.trim() : "";
    const assetName =
      typeof rawAssetName === "string" ? rawAssetName.trim() : undefined;

    if (audioEntry && audioEntry instanceof File) {
      if (audioEntry.size === 0) {
        return NextResponse.json(
          { error: "Recorded audio was empty." },
          { status: 400 },
        );
      }
      if (audioEntry.size > MAX_AUDIO_BYTES) {
        return NextResponse.json(
          { error: "Audio exceeds the 1 MB maximum size." },
          { status: 400 },
        );
      }
      if (!audioEntry.type || !isAllowedAudioMime(audioEntry.type)) {
        return NextResponse.json(
          { error: "Unsupported or missing audio format." },
          { status: 400 },
        );
      }

      // Keep audio strictly in memory for the single Gemini request; never persist it.
      const buffer = Buffer.from(await audioEntry.arrayBuffer());

      try {
        const triage = await runGeminiTriage({
          audioBuffer: buffer,
          audioMimeType: audioEntry.type || "audio/webm",
          assetName,
        });
        return NextResponse.json({ source: "gemini", triage });
      } catch {
        if (text.length >= 3) {
          return NextResponse.json({
            source: "fallback",
            warning:
              "AI audio triage is unavailable; classified using your text instead.",
            triage: classifyTextFallback(text, assetName),
          });
        }
        return NextResponse.json({
          source: "fallback_needed",
          warning:
            "AI voice transcription is unavailable (missing GEMINI_API_KEY or API error). Please type a short description below.",
        });
      }
    }

    const parsedText = triageTextInputSchema.safeParse({ text, assetName });
    if (!parsedText.success) {
      return NextResponse.json(
        { error: "Please provide audio or at least 3 characters of text." },
        { status: 400 },
      );
    }

    return handleTextTriage(parsedText.data.text, parsedText.data.assetName);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = triageTextInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  return handleTextTriage(parsed.data.text, parsed.data.assetName);
}

async function handleTextTriage(text: string, assetName?: string) {
  try {
    const triage = await runGeminiTriage({ text, assetName });
    return NextResponse.json({ source: "gemini", triage });
  } catch {
    return NextResponse.json({
      source: "fallback",
      warning: "Classified locally with keyword fallback (Gemini unavailable).",
      triage: classifyTextFallback(text, assetName),
    });
  }
}
