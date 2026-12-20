import { z } from "zod";
import { fitProfileSchema } from "./profile";
import type { FitProfile } from "./types";

export function withProfileIdentity(input: z.infer<typeof fitProfileSchema>): FitProfile {
  return {
    ...input,
    id: "api-request",
    updatedAt: new Date().toISOString(),
    isSample: false,
  };
}

export const fitFeedbackValuesSchema = z.object({
  chest: z.enum(["too-tight", "perfect", "too-loose"]).optional(),
  shoulders: z.enum(["too-tight", "perfect", "too-loose"]).optional(),
  length: z.enum(["too-short", "perfect", "too-long"]).optional(),
  waist: z.enum(["too-tight", "perfect", "too-loose"]).optional(),
});

export const fitMemoryEntrySchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  productName: z.string(),
  brandId: z.string(),
  category: z.enum(["T-Shirts", "Shirts", "Jeans", "Trousers", "Hoodies"]),
  fitType: z.enum(["slim", "regular", "relaxed", "oversized"]),
  purchasedSize: z.string().optional(),
  feedback: fitFeedbackValuesSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  isSample: z.boolean().optional(),
});

export const recommendRequestSchema = z.object({
  profile: fitProfileSchema,
  productId: z.string().min(1).max(120),
  fitMemory: z.array(fitMemoryEntrySchema).max(200).optional(),
});

export const translateRequestSchema = z.object({
  sourceBrandId: z.string().min(1).max(80),
  targetBrandId: z.string().min(1).max(80),
  category: z.enum(["T-Shirts", "Shirts", "Jeans", "Trousers", "Hoodies"]),
  size: z.string().min(1).max(8),
});

export type RecommendRequest = z.infer<typeof recommendRequestSchema>;
export type TranslateRequest = z.infer<typeof translateRequestSchema>;
