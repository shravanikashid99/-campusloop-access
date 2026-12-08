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
