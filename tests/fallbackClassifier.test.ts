import { describe, expect, it } from "vitest";
import {
  classifyCategoryFromText,
  classifySeverityFromText,
  classifyTextFallback,
} from "@/lib/fallbackClassifier";

describe("lib/fallbackClassifier.ts", () => {
  it("classifies electrical and critical hazards accurately", () => {
    const result = classifyTextFallback(
      "Sparks coming from the power socket near water cooler",
      "Hostel B Water Cooler #2",
    );

    expect(result.category).toBe("electrical");
    expect(result.severity).toBe("critical");
    expect(result.language).toBe("en");
    expect(result.transcript).toBe(
      "Sparks coming from the power socket near water cooler",
    );
    expect(result.translated_text).toBe(result.transcript);
    expect(result.title.length).toBeGreaterThanOrEqual(3);
  });

  it("classifies plumbing, structural, equipment, hygiene, and other categories", () => {
    expect(classifyCategoryFromText("Drain pipe is leaking paani")).toBe(
      "plumbing",
    );
    expect(classifyCategoryFromText("Broken door hinge and cracked wall")).toBe(
      "structural",
    );
    expect(classifyCategoryFromText("Lathe chuck guard latch is loose")).toBe(
      "equipment",
    );
    expect(classifyCategoryFromText("Bad odor and dirty washroom floor")).toBe(
      "hygiene",
    );
    expect(classifyCategoryFromText("Need someone to inspect this unit")).toBe(
      "other",
    );
  });

  it("assigns critical, medium, and low severities based on hazard keywords", () => {
    expect(classifySeverityFromText("Burning smell and smoke from motor")).toBe(
      "critical",
    );
    expect(classifySeverityFromText("Washing machine drain hose is loose")).toBe(
      "medium",
    );
    expect(classifySeverityFromText("Label sticker is slightly faded")).toBe(
      "low",
    );
  });

  it("truncates long titles cleanly", () => {
    const longText =
      "The exhaust fan in the chemistry lab fume hood has been making a loud rattling noise and barely pulling air for the entire morning session";
    const result = classifyTextFallback(longText);

    expect(result.title.length).toBeLessThanOrEqual(72);
    expect(result.title.endsWith("...")).toBe(true);
  });
});
