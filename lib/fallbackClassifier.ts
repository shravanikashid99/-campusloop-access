import type { TriageResult } from "./schemas";
import type { Category, Severity } from "./types";

const CATEGORY_KEYWORDS: { category: Category; keywords: string[] }[] = [
  {
    category: "electrical",
    keywords: [
      "electric",
      "electrical",
      "spark",
      "sparks",
      "shock",
      "wire",
      "wiring",
      "socket",
      "switch",
      "switchboard",
      "outlet",
      "power",
      "short circuit",
      "breaker",
      "voltage",
      "bijli",
      "current",
      "light",
    ],
  },
  {
    category: "plumbing",
    keywords: [
      "leak",
      "leaking",
      "water",
      "pipe",
      "drain",
      "clog",
      "flood",
      "flooding",
      "drip",
      "dripping",
      "tap",
      "faucet",
      "valve",
      "hose",
      "paani",
      "overflow",
    ],
  },
  {
    category: "hygiene",
    keywords: [
      "smell",
      "odor",
      "dirty",
      "mold",
      "trash",
      "garbage",
      "washroom",
      "toilet",
      "restroom",
      "sewage",
      "sanitation",
      "hygiene",
      "clean",
      "unclean",
      "pest",
    ],
  },
  {
    category: "structural",
    keywords: [
      "crack",
      "wall",
      "ceiling",
      "roof",
      "floor",
      "door",
      "window",
      "stair",
      "railing",
      "hinge",
      "tile",
      "broken glass",
      "ceiling tile",
    ],
  },
  {
    category: "equipment",
    keywords: [
      "machine",
      "lathe",
      "cooler",
      "fume hood",
      "hood",
      "fan",
      "motor",
      "centrifuge",
      "extractor",
      "guard",
      "latch",
      "button",
      "sensor",
      "belt",
      "exhaust",
      "suction",
      "alarm",
    ],
  },
];

const CRITICAL_KEYWORDS = [
  "spark",
  "sparks",
  "shock",
  "electrocution",
  "fire",
  "smoke",
  "burn",
  "burning",
  "burnt",
  "gas leak",
  "chemical",
  "fume",
  "exposed wire",
  "live wire",
  "short circuit",
  "flood",
  "flooding",
  "hazard",
  "unsafe",
  "danger",
  "emergency",
];

const MEDIUM_KEYWORDS = [
  "leak",
  "leaking",
  "broken",
  "not working",
  "stopped",
  "stuck",
  "loose",
  "jammed",
  "rattle",
  "rattling",
  "clog",
  "weak",
  "slippery",
  "overflow",
  "damaged",
];

function includesKeyword(text: string, keyword: string): boolean {
  return text.includes(keyword);
}

/** Classifies a facility issue into a category using deterministic keyword rules. */
export function classifyCategoryFromText(text: string): Category {
  const lower = text.toLowerCase();
  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.keywords.some((kw) => includesKeyword(lower, kw))) {
      return entry.category;
    }
  }
  return "other";
}

/** Classifies safety severity ("critical" | "medium" | "low") from text keywords. */
export function classifySeverityFromText(text: string): Severity {
  const lower = text.toLowerCase();
  if (CRITICAL_KEYWORDS.some((kw) => includesKeyword(lower, kw))) {
    return "critical";
  }
  if (MEDIUM_KEYWORDS.some((kw) => includesKeyword(lower, kw))) {
    return "medium";
  }
  return "low";
}

function buildFallbackTitle(text: string, assetName?: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  const base = cleaned.length <= 72 ? cleaned : `${cleaned.slice(0, 69).trimEnd()}...`;
  if (base.length >= 3) return base;
  return assetName ? `Issue on ${assetName}` : "Campus facility issue";
}

/**
 * Keyword-based fallback triage used when the mic is unavailable,
 * GEMINI_API_KEY is missing, or the AI call fails.
 */
export function classifyTextFallback(
  text: string,
  assetName?: string,
): TriageResult {
  const cleaned = text.replace(/\s+/g, " ").trim();
  return {
    transcript: cleaned,
    language: "en",
    translated_text: cleaned,
    title: buildFallbackTitle(cleaned, assetName),
    category: classifyCategoryFromText(cleaned),
    severity: classifySeverityFromText(cleaned),
  };
}
