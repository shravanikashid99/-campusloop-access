import { z } from "zod";

export const categorySchema = z.enum([
  "electrical",
  "plumbing",
  "structural",
  "equipment",
  "hygiene",
  "other",
]);

export const severitySchema = z.enum(["low", "medium", "critical"]);

export const submitReportSchema = z.object({
  assetId: z.string().uuid("Invalid asset ID"),
  reporterId: z
    .string()
    .trim()
    .min(4, "Reporter ID is required")
    .max(100, "Reporter ID is too long"),
  rawTranscript: z
    .string()
    .trim()
    .min(3, "Please describe the problem (at least 3 characters)")
    .max(2000, "Description must be under 2000 characters"),
  translatedText: z
    .string()
    .trim()
    .min(3)
    .max(2000)
    .optional(),
  language: z.string().trim().min(2).max(20).default("en"),
  title: z.string().trim().min(3).max(160).optional(),
  category: categorySchema.default("other"),
  severity: severitySchema.default("medium"),
});

export type SubmitReportPayload = z.infer<typeof submitReportSchema>;

export const staffActionSchema = z.object({
  action: z.enum(["start_work", "post_fix"]),
  note: z.string().trim().max(1000).default(""),
});

export type StaffActionPayload = z.infer<typeof staffActionSchema>;

export const verifyIssueSchema = z.object({
  reporterId: z
    .string()
    .trim()
    .min(4, "Reporter ID is required")
    .max(100, "Reporter ID is too long"),
  verdict: z.enum(["works_now", "still_broken"]),
  note: z.string().trim().max(1000).default(""),
});

export type VerifyIssuePayload = z.infer<typeof verifyIssueSchema>;

export const triageResultSchema = z.object({
  transcript: z.string().trim().min(1).max(2000),
  language: z.string().trim().min(2).max(20),
  translated_text: z.string().trim().min(1).max(2000),
  title: z.string().trim().min(3).max(160),
  category: categorySchema,
  severity: severitySchema,
});

export type TriageResult = z.infer<typeof triageResultSchema>;

export const triageTextInputSchema = z.object({
  text: z
    .string()
    .trim()
    .min(3, "Please enter at least 3 characters to classify.")
    .max(2000),
  assetName: z.string().trim().max(160).optional(),
});

export const resetDemoSchema = z.object({
  confirm: z.literal(true),
});

export const createAssetSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Facility or asset name must be at least 3 characters.")
    .max(120, "Name must be under 120 characters."),
  location: z
    .string()
    .trim()
    .min(3, "Location must be at least 3 characters.")
    .max(160, "Location must be under 160 characters."),
  zoneType: z.enum(["hostel", "lab", "workshop"]),
});

export type CreateAssetPayload = z.infer<typeof createAssetSchema>;
