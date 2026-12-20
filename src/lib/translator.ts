import { buildBrandBaseSpec, getBrand, getBrandSizes } from "@/data/brands";
import {
  BOTTOM_DIMENSIONS,
  isTopCategory,
  TOP_DIMENSIONS,
  type Brand,
  type Category,
  type Dimension,
  type SizeSpec,
} from "./types";
import { DIMENSION_LABELS } from "./engine";

/**
 * SIZE TRANSLATOR
 * ---------------
 * Compares the average (base) garment measurements of one brand's regular-fit
 * label with every candidate label in another brand. This is a label-to-label
 * comparison, not a personal recommendation, and it never claims that two
 * labels are identical.
 */

const TRANSLATE_SIGMA: Record<Dimension, number> = {
  chest: 5,
  shoulder: 3,
  length: 4,
  waist: 4,
  hip: 5,
  inseam: 3,
};

const TRANSLATE_WEIGHTS: Record<Dimension, number> = {
  chest: 0.4,
  shoulder: 0.25,
  length: 0.35,
  waist: 0.4,
  hip: 0.3,
  inseam: 0.3,
};

export interface TranslationDifference {
  dimension: Dimension;
  label: string;
  sourceCm: number;
  targetCm: number;
  deltaCm: number;
  direction: "larger" | "smaller" | "same";
}

export interface TranslationCandidate {
  size: string;
  spec: SizeSpec;
  compatibility: number;
  differences: TranslationDifference[];
}

export interface SizeTranslation {
  available: true;
  category: Category;
  sourceBrand: Brand;
  targetBrand: Brand;
  sourceSize: string;
  sourceSpec: SizeSpec;
  match: TranslationCandidate;
  alternative: TranslationCandidate | null;
  candidates: TranslationCandidate[];
  verdict: "close" | "approximate" | "loose";
  headline: string;
  note: string;
}

export interface SizeTranslationUnavailable {
  available: false;
  reason: string;
}

export type SizeTranslationResult = SizeTranslation | SizeTranslationUnavailable;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function translateSize(params: {
  sourceBrandId: string;
  targetBrandId: string;
  category: Category;
  size: string;
}): SizeTranslationResult {
  const { sourceBrandId, targetBrandId, category, size } = params;
  const sourceBrand = getBrand(sourceBrandId);
  const targetBrand = getBrand(targetBrandId);
  if (!sourceBrand || !targetBrand) {
    return { available: false, reason: "Select two supported brands to compare sizes." };
  }
  if (sourceBrandId === targetBrandId) {
    return { available: false, reason: "Choose a different target brand to translate this size." };
  }

  const sourceSpec = buildBrandBaseSpec(sourceBrandId, category, size);
  if (!sourceSpec) {
    return { available: false, reason: `Size ${size} is not part of the demo ${sourceBrand.name} ${category} run.` };
  }

  const dimensions = isTopCategory(category) ? TOP_DIMENSIONS : BOTTOM_DIMENSIONS;
  const candidates: TranslationCandidate[] = [];

  for (const targetSize of getBrandSizes(targetBrandId, category)) {
    const spec = buildBrandBaseSpec(targetBrandId, category, targetSize);
    if (!spec) continue;

    let weightedScore = 0;
    let weightSum = 0;
    const differences: TranslationDifference[] = [];

    for (const dimension of dimensions) {
      const sourceCm = sourceSpec[dimension];
      const targetCm = spec[dimension];
      if (typeof sourceCm !== "number" || typeof targetCm !== "number") continue;
      const deltaCm = round1(targetCm - sourceCm);
      const score = 100 * Math.exp(-0.5 * Math.pow(deltaCm / TRANSLATE_SIGMA[dimension], 2));
      weightedScore += score * TRANSLATE_WEIGHTS[dimension];
      weightSum += TRANSLATE_WEIGHTS[dimension];
      differences.push({
        dimension,
        label: DIMENSION_LABELS[dimension],
        sourceCm: round1(sourceCm),
        targetCm: round1(targetCm),
        deltaCm,
        direction: deltaCm > 0.05 ? "larger" : deltaCm < -0.05 ? "smaller" : "same",
      });
    }

    if (weightSum === 0) continue;
    candidates.push({
      size: targetSize,
      spec,
      compatibility: Math.round(weightedScore / weightSum),
      differences,
    });
  }

  if (candidates.length === 0) {
    return { available: false, reason: "No comparable target sizes were found in the demo dataset." };
  }

  const ranked = [...candidates].sort((a, b) => b.compatibility - a.compatibility);
  const match = ranked[0];
  const alternative = ranked[1] ?? null;
  const verdict: SizeTranslation["verdict"] =
    match.compatibility >= 92 ? "close" : match.compatibility >= 80 ? "approximate" : "loose";

  const headline =
    verdict === "close"
      ? `${sourceBrand.name} ${size} → ${targetBrand.name} ${match.size} (estimated equivalent)`
      : verdict === "approximate"
        ? `${sourceBrand.name} ${size} ≈ ${targetBrand.name} ${match.size} (approximate equivalent)`
        : `${sourceBrand.name} ${size} → closest is ${targetBrand.name} ${match.size}`;

  return {
    available: true,
    category,
    sourceBrand,
    targetBrand,
    sourceSize: size,
    sourceSpec,
    match,
    alternative,
    candidates: ranked,
    verdict,
    headline,
    note: "Size labels are not universal. This compares demo base garment measurements for a regular-fit label. Two labels with the same name can still fit differently once fabric, cut and product fit type change.",
  };
}

export function brandLabelForCategory(category: Category): string {
  return isTopCategory(category) ? "alpha sizes (XS–XXL)" : "waist sizes (28–38)";
}
