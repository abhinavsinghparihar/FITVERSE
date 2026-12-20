import { FIT_LABELS } from "./profile";
import {
  BOTTOM_DIMENSIONS,
  isTopCategory,
  TOP_DIMENSIONS,
  type Dimension,
  type DimensionComparison,
  type FitMemoryEntry,
  type FitPreference,
  type FitProfile,
  type MemoryAdjustmentSummary,
  type Product,
  type SizeEvaluation,
  type SizeRecommendation,
  type SizeRecommendationResult,
  type SizeSpec,
} from "./types";

/**
 * UNIVERSAL SIZE ENGINE
 * ---------------------
 * Deterministic, explainable scoring. No generative model, no hidden magic.
 *
 * For each candidate size:
 *  1. Build a target garment measurement for every relevant dimension from
 *     body measurement + preferred ease + Fit Memory adjustment.
 *  2. Score each dimension with a Gaussian closeness curve around the target:
 *        match = 100 × exp(−0.5 × (difference / sigma)²)
 *     where difference = garment measurement − target and sigma is the
 *     dimension's tolerance.
 *  3. Take a weighted mean of dimension scores (see DIMENSION_WEIGHTS).
 *  4. Apply safety penalties if a garment is smaller than the body itself.
 *
 * Confidence = best fit score × data-quality factor × dimension-coverage factor.
 * Demo data can never be presented as verified, and missing measurements are
 * never invented.
 */

export const DIMENSION_LABELS: Record<Dimension, string> = {
  chest: "Chest",
  shoulder: "Shoulder",
  length: "Length",
  waist: "Waist",
  hip: "Hip",
  inseam: "Inseam",
};

export const DIMENSION_WEIGHTS: Record<Dimension, number> = {
  chest: 0.45,
  shoulder: 0.25,
  length: 0.3,
  waist: 0.42,
  hip: 0.3,
  inseam: 0.28,
};

const DIMENSION_SIGMA: Record<Dimension, number> = {
  chest: 11,
  shoulder: 4.5,
  length: 6.5,
  waist: 7,
  hip: 8,
  inseam: 5,
};

const CLOSE_THRESHOLD: Record<Dimension, number> = {
  chest: 3.5,
  shoulder: 1.8,
  length: 3.5,
  waist: 2.5,
  hip: 3.5,
  inseam: 2.5,
};

interface Ease {
  chest: number;
  shoulder: number;
  length: number;
  waist: number;
  hip: number;
  inseam: number;
}

/** Preferred garment ease (cm) by fit preference. */
export const PREFERENCE_EASE: Record<FitPreference, Ease> = {
  slim: { chest: 7, shoulder: 1.2, length: -2, waist: 1.5, hip: 2.5, inseam: 0 },
  regular: { chest: 13, shoulder: 2.5, length: 0.5, waist: 4, hip: 5, inseam: 0.5 },
  relaxed: { chest: 18, shoulder: 4, length: 2, waist: 7, hip: 8, inseam: 1 },
  oversized: { chest: 24, shoulder: 6.5, length: 4, waist: 11.5, hip: 13, inseam: 2 },
};

/** Target top length is derived from height as a garment-length guide. */
const TOP_LENGTH_FACTOR: Record<"T-Shirts" | "Shirts" | "Hoodies", number> = {
  "T-Shirts": 0.405,
  Shirts: 0.425,
  Hoodies: 0.41,
};

const MEMORY_LIMITS: Record<Dimension, number> = {
  chest: 6,
  shoulder: 2.5,
  length: 4,
  waist: 4,
  hip: 4,
  inseam: 4,
};

interface MemoryComputation {
  summary: MemoryAdjustmentSummary;
  values: Partial<Record<Dimension, number>>;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function getMemoryAdjustments(product: Product, fitMemory: FitMemoryEntry[]): MemoryComputation {
  const productIsTop = isTopCategory(product.category);
  const totals: Partial<Record<Dimension, number>> = {};
  const entriesByDimension: Partial<Record<Dimension, number>> = {};
  let relevantEntries = 0;

  for (const entry of fitMemory) {
    const entryIsTop = isTopCategory(entry.category);
    if (entryIsTop !== productIsTop) continue;

    let weight = entry.category === product.category ? 1 : 0.35;
    if (entry.fitType === product.fitType) weight *= 1.15;
    relevantEntries += 1;

    const add = (dimension: Dimension, delta: number) => {
      totals[dimension] = (totals[dimension] ?? 0) + delta * weight;
      entriesByDimension[dimension] = (entriesByDimension[dimension] ?? 0) + 1;
    };

    const { feedback } = entry;
    if (productIsTop) {
      if (feedback.chest === "too-tight") add("chest", 3.5);
      if (feedback.chest === "too-loose") add("chest", -3);
      if (feedback.shoulders === "too-tight") add("shoulder", 1.5);
      if (feedback.shoulders === "too-loose") add("shoulder", -1.5);
      if (feedback.length === "too-short") add("length", 2.5);
      if (feedback.length === "too-long") add("length", -2);
    } else {
      if (feedback.waist === "too-tight") add("waist", 2.5);
      if (feedback.waist === "too-loose") add("waist", -2);
      if (feedback.length === "too-short") add("inseam", 2.5);
      if (feedback.length === "too-long") add("inseam", -2);
    }
  }

  const values: Partial<Record<Dimension, number>> = {};
  const reasons: string[] = [];

  (Object.keys(totals) as Dimension[]).forEach((dimension) => {
    const raw = totals[dimension] ?? 0;
    const clamped = Math.max(-MEMORY_LIMITS[dimension], Math.min(MEMORY_LIMITS[dimension], raw));
    const rounded = round1(clamped);
    if (Math.abs(rounded) < 0.05) return;
    values[dimension] = rounded;
    const count = entriesByDimension[dimension] ?? 0;
    const direction = rounded > 0 ? "more room" : "less room";
    reasons.push(
      `${DIMENSION_LABELS[dimension]} feedback (${count} ${count === 1 ? "entry" : "entries"}) shifted your target by ${Math.abs(rounded)} cm toward ${direction}.`,
    );
  });

  return {
    values,
    summary: {
      applied: reasons.length > 0,
      totalWeight: round1(relevantEntries),
      byDimension: values,
      reasons,
      entryCount: relevantEntries,
    },
  };
}

interface DimensionTarget {
  dimension: Dimension;
  bodyCm: number | null;
  targetCm: number;
}

function buildTargets(profile: FitProfile, product: Product, adjustments: Partial<Record<Dimension, number>>): DimensionTarget[] {
  const ease = PREFERENCE_EASE[profile.fitPreference];
  const targets: DimensionTarget[] = [];

  if (isTopCategory(product.category)) {
    if (profile.chestCm !== undefined) {
      targets.push({
        dimension: "chest",
        bodyCm: profile.chestCm,
        targetCm: round1(profile.chestCm + ease.chest + (adjustments.chest ?? 0)),
      });
    }
    if (profile.shoulderCm !== undefined) {
      targets.push({
        dimension: "shoulder",
        bodyCm: profile.shoulderCm,
        targetCm: round1(profile.shoulderCm + ease.shoulder + (adjustments.shoulder ?? 0)),
      });
    }
    const factor = TOP_LENGTH_FACTOR[product.category as "T-Shirts" | "Shirts" | "Hoodies"];
    targets.push({
      dimension: "length",
      bodyCm: null,
      targetCm: round1(profile.heightCm * factor + ease.length + (adjustments.length ?? 0)),
    });
    return targets;
  }

  if (profile.waistCm !== undefined) {
    targets.push({
      dimension: "waist",
      bodyCm: profile.waistCm,
      targetCm: round1(profile.waistCm + ease.waist + (adjustments.waist ?? 0)),
    });
  }
  if (profile.hipCm !== undefined) {
    targets.push({
      dimension: "hip",
      bodyCm: profile.hipCm,
      targetCm: round1(profile.hipCm + ease.hip + (adjustments.hip ?? 0)),
    });
  }
  if (profile.inseamCm !== undefined) {
    targets.push({
      dimension: "inseam",
      bodyCm: profile.inseamCm,
      targetCm: round1(profile.inseamCm + ease.inseam + (adjustments.inseam ?? 0)),
    });
  }
  return targets;
}

function passesSafetyFloor(dimension: Dimension, bodyCm: number | null, garmentCm: number): boolean {
  if (bodyCm === null) return true;
  if (dimension === "chest") return garmentCm >= bodyCm + 2;
  if (dimension === "waist") return garmentCm >= bodyCm + 0.5;
  if (dimension === "shoulder") return garmentCm >= bodyCm - 0.5;
  if (dimension === "hip") return garmentCm >= bodyCm + 0.5;
  return true;
}

function scoreDimension(
  target: DimensionTarget,
  garmentCm: number,
): { match: number; difference: number; status: DimensionComparison["status"] } {
  const { dimension, bodyCm, targetCm } = target;
  const difference = round1(garmentCm - targetCm);
  let match = 100 * Math.exp(-0.5 * Math.pow(difference / DIMENSION_SIGMA[dimension], 2));
  if (!passesSafetyFloor(dimension, bodyCm, garmentCm)) {
    match *= 0.55;
  }
  const threshold = CLOSE_THRESHOLD[dimension];
  const status: DimensionComparison["status"] =
    difference > threshold ? "roomy" : difference < -threshold ? "tight" : "close";
  return { match, difference, status };
}

function evaluateSize(
  size: string,
  spec: SizeSpec,
  targets: DimensionTarget[],
): { evaluation: Omit<SizeEvaluation, "isBest" | "isAlternative"> | null; weightCovered: number } {
  const comparisons: DimensionComparison[] = [];
  let weightedScore = 0;
  let weightCovered = 0;
  let weightedAbsDiff = 0;

  for (const target of targets) {
    const garmentCm = spec[target.dimension];
    if (typeof garmentCm !== "number") continue;
    const scored = scoreDimension(target, garmentCm);
    const weight = DIMENSION_WEIGHTS[target.dimension];
    weightedScore += weight * scored.match;
    weightCovered += weight;
    weightedAbsDiff += weight * Math.abs(scored.difference);
    comparisons.push({
      dimension: target.dimension,
      label: DIMENSION_LABELS[target.dimension],
      bodyCm: target.bodyCm,
      targetCm: target.targetCm,
      garmentCm: round1(garmentCm),
      differenceCm: scored.difference,
      matchPercent: Math.round(scored.match),
      status: scored.status,
    });
  }

  if (weightCovered === 0) return { evaluation: null, weightCovered };

  return {
    evaluation: {
      size,
      fitScore: round1(weightedScore / weightCovered),
      confidence: 0,
      comparisons,
      weightedDifferenceCm: round1(weightedAbsDiff / weightCovered),
    },
    weightCovered,
  };
}

function listLabels(labels: string[]): string {
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

function dataQualityFactor(product: Product): number {
  if (product.verificationStatus === "verified") return 1;
  if (product.verificationStatus === "demo") return 0.94;
  return 0.85;
}

function dataLabelFor(product: Product): string {
  if (product.verificationStatus === "verified") return "Verified garment measurements";
  if (product.verificationStatus === "demo") return "Demo estimate — sample garment data, not official";
  return "Estimate — garment chart is not verified";
}

export function recommendSize(
  profile: FitProfile,
  product: Product,
  fitMemory: FitMemoryEntry[] = [],
): SizeRecommendationResult {
  const productIsTop = isTopCategory(product.category);
  const chartSizes = Object.keys(product.sizeChart).filter((size) =>
    product.availableSizes.length === 0 ? true : product.availableSizes.includes(size),
  );

  if (chartSizes.length === 0) {
    return {
      available: false,
      productId: product.id,
      reason: "No garment measurements are available for this product. FITVERSE will not guess a size.",
      dataLabel: "Recommendation unavailable",
      verificationStatus: product.verificationStatus,
    };
  }

  const memory = getMemoryAdjustments(product, fitMemory);
  const targets = buildTargets(profile, product, memory.values);
  const groupDimensions = productIsTop ? TOP_DIMENSIONS : BOTTOM_DIMENSIONS;
  const totalGroupWeight = groupDimensions.reduce((sum, dimension) => sum + DIMENSION_WEIGHTS[dimension], 0);

  if (targets.length === 0) {
    return {
      available: false,
      productId: product.id,
      reason: productIsTop
        ? "Add your chest and shoulder measurements to get a size estimate for tops."
        : "Add your waist measurement to get a size estimate for bottoms.",
      dataLabel: "More measurements needed",
      verificationStatus: product.verificationStatus,
    };
  }

  const evaluated = chartSizes
    .map((size, order) => {
      const result = evaluateSize(size, product.sizeChart[size], targets);
      return result.evaluation ? { ...result.evaluation, weightCovered: result.weightCovered, order } : null;
    })
    .filter((entry): entry is Omit<SizeEvaluation, "isBest" | "isAlternative"> & { weightCovered: number; order: number } => entry !== null);

  if (evaluated.length === 0) {
    return {
      available: false,
      productId: product.id,
      reason: "This product chart does not contain measurements for your body dimensions.",
      dataLabel: "Recommendation unavailable",
      verificationStatus: product.verificationStatus,
    };
  }

  const sortedForBest = [...evaluated].sort((a, b) => {
    if (Math.abs(b.fitScore - a.fitScore) < 0.05) {
      // Near-ties resolve toward extra room for relaxed/oversized preferences.
      if (profile.fitPreference === "relaxed" || profile.fitPreference === "oversized") {
        return b.order - a.order;
      }
      return a.order - b.order;
    }
    return b.fitScore - a.fitScore;
  });

  const bestRaw = sortedForBest[0];
  const alternativeRaw = sortedForBest[1] ?? null;
  const quality = dataQualityFactor(product);
  const totalWeight = totalGroupWeight;

  const withConfidence = evaluated.map(({ weightCovered, order: _order, ...evaluation }) => {
    const coverage = Math.min(1, weightCovered / totalWeight);
    const coverageFactor = 0.88 + 0.12 * coverage;
    const confidence = Math.max(5, Math.min(98, Math.round(evaluation.fitScore * quality * coverageFactor)));
    const full: SizeEvaluation = {
      ...evaluation,
      confidence,
      isBest: evaluation.size === bestRaw.size,
      isAlternative: alternativeRaw !== null && evaluation.size === alternativeRaw.size,
    };
    return { full, weightCovered, coverage };
  });

  const best = withConfidence.find((item) => item.full.isBest);
  if (!best) {
    return {
      available: false,
      productId: product.id,
      reason: "FITVERSE could not evaluate this size chart.",
      dataLabel: "Recommendation unavailable",
      verificationStatus: product.verificationStatus,
    };
  }

  const bestEvaluation = best.full;
  const alternative = withConfidence.find((item) => item.full.isAlternative)?.full ?? null;
  const margin = alternative ? round1(bestEvaluation.fitScore - alternative.fitScore) : 100;
  const betweenSizes = alternative !== null && margin < 3;
  const missingMeasurements: string[] = [];

  if (productIsTop) {
    if (profile.chestCm === undefined) missingMeasurements.push("Chest");
    if (profile.shoulderCm === undefined) missingMeasurements.push("Shoulder width");
  } else {
    if (profile.hipCm === undefined) missingMeasurements.push("Hip");
    if (profile.inseamCm === undefined) missingMeasurements.push("Inseam");
  }

  const closeLabels = bestEvaluation.comparisons.filter((c) => c.status === "close").map((c) => c.label.toLowerCase());
  const tightLabels = bestEvaluation.comparisons.filter((c) => c.status === "tight").map((c) => c.label.toLowerCase());
  const roomyLabels = bestEvaluation.comparisons.filter((c) => c.status === "roomy").map((c) => c.label.toLowerCase());

  const explanationParts: string[] = [
    `Size ${bestEvaluation.size} is your closest match based on the available garment measurements.`,
  ];

  if (closeLabels.length > 0) {
    explanationParts.push(`${listLabels(closeLabels).replace(/^./, (char) => char.toUpperCase())} ${closeLabels.length === 1 ? "is" : "are"} close to your ${FIT_LABELS[profile.fitPreference].toLowerCase()} fit target.`);
  }
  if (tightLabels.length > 0) {
    explanationParts.push(`${listLabels(tightLabels).replace(/^./, (char) => char.toUpperCase())} ${tightLabels.length === 1 ? "runs" : "run"} tighter than your target.`);
  }
  if (roomyLabels.length > 0) {
    explanationParts.push(`${listLabels(roomyLabels).replace(/^./, (char) => char.toUpperCase())} ${roomyLabels.length === 1 ? "gives" : "give"} a little extra room.`);
  }
  if (memory.summary.applied) {
    const adjusted = (Object.keys(memory.values) as Dimension[]).map((dimension) => DIMENSION_LABELS[dimension].toLowerCase());
    explanationParts.push(`Fit Memory adjusted your target for ${listLabels(adjusted)} from earlier feedback. Your body measurements were not changed.`);
  }
  if (missingMeasurements.length > 0) {
    explanationParts.push(`Add ${listLabels(missingMeasurements)} to your passport for a stronger estimate.`);
  }
  if (product.verificationStatus !== "verified") {
    explanationParts.push("This uses sample garment data, so treat it as an estimate rather than a verified brand recommendation.");
  }

  let sizeNote: string | null = null;
  if (betweenSizes && alternative) {
    const bestIndex = product.availableSizes.indexOf(bestEvaluation.size);
    const alternativeIndex = product.availableSizes.indexOf(alternative.size);
    const alternativeIsLarger = alternativeIndex > bestIndex;
    sizeNote = `You sit between ${bestEvaluation.size} and ${alternative.size}. ${bestEvaluation.size} scores slightly closer; choose ${alternative.size} if you want ${alternativeIsLarger ? "extra room" : "a closer fit"}.`;
  } else if (alternative) {
    sizeNote = `Closest alternative: ${alternative.size} at ${alternative.confidence}% confidence.`;
  }

  const confidence = bestEvaluation.confidence;
  const result: SizeRecommendation = {
    available: true,
    productId: product.id,
    recommendedSize: bestEvaluation.size,
    alternativeSize: alternative?.size ?? null,
    confidence,
    fitScore: bestEvaluation.fitScore,
    confidenceLabel: confidence >= 85 ? "High" : confidence >= 70 ? "Medium" : "Low",
    isEstimate: product.verificationStatus !== "verified",
    dataLabel: dataLabelFor(product),
    verificationStatus: product.verificationStatus,
    measurementSource: product.measurementSource,
    explanation: explanationParts.join(" "),
    betweenSizes,
    sizeNote,
    comparisons: bestEvaluation.comparisons,
    evaluations: withConfidence.map((item) => item.full),
    memory: memory.summary,
    missingMeasurements,
    dataCoverage: Math.round(best.coverage * 100),
  };

  return result;
}

export function formatSignedCm(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  if (rounded === 0) return "0 cm";
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)} cm`;
}

export function comparisonStatusLabel(comparison: DimensionComparison): string {
  if (comparison.status === "close") return "Close to target";
  if (comparison.status === "roomy") return "Roomier than target";
  return "Tighter than target";
}
