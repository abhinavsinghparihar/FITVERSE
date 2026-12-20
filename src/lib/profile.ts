import { z } from "zod";
import type { Category, CategoryFocus, FitProfile, FitPreference, UnitSystem } from "./types";

export const DEMO_PROFILE: FitProfile = {
  id: "sample-profile",
  heightCm: 167,
  weightKg: 60,
  chestCm: 90,
  waistCm: 76,
  shoulderCm: 42,
  fitPreference: "regular",
  categoryFocus: "both",
  updatedAt: "2026-12-01T09:00:00.000Z",
  isSample: true,
};

const requiredNumber = (min: number, max: number, label: string) =>
  z
    .number({ error: `${label} must be a number.` })
    .finite(`${label} must be a number.`)
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} must be at most ${max}.`);

const optionalNumber = (min: number, max: number, label: string) =>
  z
    .number({ error: `${label} must be a number.` })
    .finite(`${label} must be a number.`)
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} must be at most ${max}.`)
    .optional();

export const fitProfileSchema = z
  .object({
    heightCm: requiredNumber(120, 230, "Height"),
    weightKg: requiredNumber(30, 250, "Weight"),
    chestCm: optionalNumber(60, 180, "Chest"),
    waistCm: optionalNumber(50, 180, "Waist"),
    hipCm: optionalNumber(60, 200, "Hip"),
    shoulderCm: optionalNumber(30, 62, "Shoulder width"),
    inseamCm: optionalNumber(55, 105, "Inseam"),
    fitPreference: z.enum(["slim", "regular", "relaxed", "oversized"]),
    categoryFocus: z.enum(["tops", "bottoms", "both"]),
  })
  .superRefine((data, ctx) => {
    const needsTops = data.categoryFocus === "tops" || data.categoryFocus === "both";
    const needsBottoms = data.categoryFocus === "bottoms" || data.categoryFocus === "both";

    if (needsTops) {
      if (data.chestCm === undefined) {
        ctx.addIssue({ code: "custom", path: ["chestCm"], message: "Add your chest measurement for tops." });
      }
      if (data.shoulderCm === undefined) {
        ctx.addIssue({ code: "custom", path: ["shoulderCm"], message: "Add your shoulder width for tops." });
      }
    }

    if (needsBottoms && data.waistCm === undefined) {
      ctx.addIssue({ code: "custom", path: ["waistCm"], message: "Add your waist measurement for bottoms." });
    }
  });

export type FitProfileInput = z.infer<typeof fitProfileSchema>;

export const FIT_LABELS: Record<FitPreference, string> = {
  slim: "Slim",
  regular: "Regular",
  relaxed: "Relaxed",
  oversized: "Oversized",
};

export const FIT_DESCRIPTIONS: Record<FitPreference, string> = {
  slim: "Close to the body with a cleaner silhouette.",
  regular: "A balanced everyday fit with comfortable room.",
  relaxed: "Extra ease through the chest, waist and sleeve.",
  oversized: "Deliberately roomy with a dropped, modern shape.",
};

export const CATEGORY_FOCUS_LABELS: Record<CategoryFocus, string> = {
  tops: "Tops first",
  bottoms: "Bottoms first",
  both: "Tops and bottoms",
};

export const CATEGORY_GROUPS: Record<Category, "tops" | "bottoms"> = {
  "T-Shirts": "tops",
  Shirts: "tops",
  Hoodies: "tops",
  Jeans: "bottoms",
  Trousers: "bottoms",
};

export function categoryNeedsProfile(category: Category, profile: FitProfile): boolean {
  const group = CATEGORY_GROUPS[category];
  if (group === "tops") {
    return profile.chestCm === undefined || profile.shoulderCm === undefined;
  }
  return profile.waistCm === undefined;
}

export function profileCompleteness(profile: FitProfile): number {
  const checks = [
    profile.heightCm,
    profile.weightKg,
    profile.chestCm,
    profile.waistCm,
    profile.hipCm,
    profile.shoulderCm,
    profile.inseamCm,
  ];
  const filled = checks.filter((value) => typeof value === "number").length;
  return Math.round((filled / checks.length) * 100);
}

export const CM_PER_INCH = 2.54;
export const KG_PER_LB = 0.45359237;

export function toDisplayLength(cm: number, unit: UnitSystem): number {
  return unit === "cm" ? cm : cm / CM_PER_INCH;
}

export function toCentimetres(value: number, unit: UnitSystem): number {
  return unit === "cm" ? value : value * CM_PER_INCH;
}

export function toDisplayWeight(kg: number, unit: UnitSystem): number {
  return unit === "cm" ? kg : kg / KG_PER_LB;
}

export function toKilograms(value: number, unit: UnitSystem): number {
  return unit === "cm" ? value : value * KG_PER_LB;
}

export function formatMeasurement(cm: number, unit: UnitSystem = "cm"): string {
  const value = toDisplayLength(cm, unit);
  return `${value.toFixed(unit === "cm" ? 0 : 1)} ${unit === "cm" ? "cm" : "in"}`;
}

export function formatSignedCm(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (rounded === 0) return "0 cm";
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)} cm`;
}

export function loadProfileFromStorage(raw: unknown): FitProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<FitProfile>;
  if (typeof candidate.heightCm !== "number" || typeof candidate.weightKg !== "number") return null;
  const fitPreference = candidate.fitPreference;
  if (fitPreference !== "slim" && fitPreference !== "regular" && fitPreference !== "relaxed" && fitPreference !== "oversized") {
    return null;
  }
  const categoryFocus = candidate.categoryFocus;
  if (categoryFocus !== "tops" && categoryFocus !== "bottoms" && categoryFocus !== "both") return null;
  return {
    id: typeof candidate.id === "string" ? candidate.id : "local-profile",
    heightCm: candidate.heightCm,
    weightKg: candidate.weightKg,
    chestCm: typeof candidate.chestCm === "number" ? candidate.chestCm : undefined,
    waistCm: typeof candidate.waistCm === "number" ? candidate.waistCm : undefined,
    hipCm: typeof candidate.hipCm === "number" ? candidate.hipCm : undefined,
    shoulderCm: typeof candidate.shoulderCm === "number" ? candidate.shoulderCm : undefined,
    inseamCm: typeof candidate.inseamCm === "number" ? candidate.inseamCm : undefined,
    fitPreference,
    categoryFocus,
    updatedAt: typeof candidate.updatedAt === "string" ? candidate.updatedAt : new Date().toISOString(),
    isSample: candidate.isSample === true,
  };
}
