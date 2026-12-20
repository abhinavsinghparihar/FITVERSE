import {
  CATEGORY_DEFS,
  FIT_PREF_LABELS,
  VERIFICATION_LABELS,
  type CategoryDef,
  type CategoryId,
  type Dimension,
  type FeedbackEntry,
  type FeedbackValue,
  type FitPref,
  type GarmentGroup,
  type Measurements,
  type Member,
  type Segment,
  type UProduct,
  type VerificationStatus,
} from "./types";
import { measurementLabel } from "./measurements";
import { round1 } from "./units";

/**
 * FITVERSE UNIVERSAL SIZE ENGINE
 * ------------------------------
 * Deterministic and explainable. No generative model and no hidden magic.
 *
 * For every candidate size of a product:
 *  1. Build a target garment measurement per dimension from the body
 *     measurement + preferred ease + Fit Memory adjustment.
 *  2. Score each dimension with a Gaussian closeness curve:
 *        match = 100 × exp(−0.5 × (difference / sigma)²)
 *  3. Combine dimensions with a weighted mean (weights below).
 *  4. Apply a safety penalty if the garment is smaller than the body itself.
 *
 * The result is a COMPATIBILITY SCORE between your measurements and the
 * garment measurements. It is never a probability that a garment will fit.
 *
 * Garment length is compared against a height-based GUIDE, not a body
 * measurement. It carries a low weight and is flagged "height-guide".
 * Body measurements are never calculated from age, height or weight.
 */

export const DIMENSION_LABELS: Record<Dimension, string> = {
  chest: "Chest",
  shoulder: "Shoulder",
  sleeve: "Sleeve",
  length: "Length",
  waist: "Waist",
  hip: "Hip",
  inseam: "Inseam",
};

export const DIMENSION_WEIGHTS: Record<Dimension, number> = {
  chest: 0.45,
  shoulder: 0.25,
  sleeve: 0.2,
  length: 0.2,
  waist: 0.42,
  hip: 0.3,
  inseam: 0.28,
};

const DIMENSION_SIGMA: Record<Dimension, number> = {
  chest: 11,
  shoulder: 4.5,
  sleeve: 4.5,
  length: 6.5,
  waist: 7,
  hip: 8,
  inseam: 5,
};

const CLOSE_THRESHOLD: Record<Dimension, number> = {
  chest: 3.5,
  shoulder: 1.8,
  sleeve: 2.5,
  length: 3.5,
  waist: 2.5,
  hip: 3.5,
  inseam: 2.5,
};

type EaseTable = Partial<Record<Dimension, Record<FitPref, number>>>;

const BASE_EASE: Record<GarmentGroup, EaseTable> = {
  top: {
    chest: { slim: 7, regular: 13, relaxed: 18, oversized: 24 },
    shoulder: { slim: 1.2, regular: 2.5, relaxed: 4, oversized: 6.5 },
    sleeve: { slim: 0, regular: 1.5, relaxed: 3, oversized: 5 },
    length: { slim: -2, regular: 0.5, relaxed: 2, oversized: 4 },
  },
  bottom: {
    waist: { slim: 1.5, regular: 4, relaxed: 7, oversized: 11.5 },
    hip: { slim: 2.5, regular: 5, relaxed: 8, oversized: 13 },
    inseam: { slim: 0, regular: 0.5, relaxed: 1, oversized: 2 },
  },
  dress: {
    chest: { slim: 3, regular: 7, relaxed: 12, oversized: 18 },
    waist: { slim: 2, regular: 6, relaxed: 10, oversized: 15 },
    hip: { slim: 3, regular: 7, relaxed: 11, oversized: 16 },
  },
  baby: {
    chest: { slim: 6, regular: 10, relaxed: 14, oversized: 18 },
    waist: { slim: 4, regular: 7, relaxed: 10, oversized: 13 },
    length: { slim: 0, regular: 3, relaxed: 5, oversized: 7 },
  },
};

/** Preferred garment ease (cm) for a segment, category and fit preference. */
export function easeFor(segment: Segment, category: CategoryId, pref: FitPref): Partial<Record<Dimension, number>> {
  const def = CATEGORY_DEFS[category];
  const table = BASE_EASE[def.group];
  const out: Partial<Record<Dimension, number>> = {};
  (Object.keys(table) as Dimension[]).forEach((dim) => {
    out[dim] = table[dim]?.[pref] ?? 0;
  });
  if (def.group === "top") {
    if (segment === "women" && out.chest !== undefined) out.chest -= 5;
    if (segment === "kids" && out.chest !== undefined) out.chest -= 3;
    if (category === "jackets" && out.chest !== undefined) out.chest += 4;
    if ((category === "hoodies" || category === "sweatshirts") && out.chest !== undefined) out.chest += 2;
  }
  if (def.group === "bottom") {
    if (segment === "women" || segment === "kids") {
      if (out.waist !== undefined) out.waist -= 1;
      if (out.hip !== undefined) out.hip -= 0.5;
    }
    if (def.stretch) {
      out.waist = -9;
      out.hip = -7;
    }
  }
  return out;
}

/** Garment-length guide as a fraction of height (guide only, never a body measurement). */
const LENGTH_FACTOR: Partial<Record<CategoryId, number>> = {
  tshirts: 0.405,
  shirts: 0.425,
  tops: 0.38,
  hoodies: 0.41,
  sweatshirts: 0.41,
  jackets: 0.42,
  "school-uniforms": 0.42,
  "baby-clothes": 0.55,
  rompers: 0.75,
};

export const ESSENTIAL_KEYS: Record<GarmentGroup, Array<keyof Measurements>> = {
  top: ["chestCm"],
  bottom: ["waistCm"],
  dress: ["chestCm", "waistCm"],
  baby: ["chestCm"],
};

const BODY_KEY: Partial<Record<Dimension, keyof Measurements>> = {
  chest: "chestCm",
  shoulder: "shoulderCm",
  sleeve: "sleeveCm",
  waist: "waistCm",
  hip: "hipCm",
  inseam: "inseamCm",
};

/* ---------- Fit Memory ---------- */

const MEMORY_LIMITS: Record<Dimension, number> = { chest: 6, shoulder: 2.5, sleeve: 4, length: 4, waist: 4, hip: 4, inseam: 4 };

const MEMORY_DELTAS: Record<Dimension, Partial<Record<FeedbackValue, number>>> = {
  chest: { "too-tight": 3.5, "too-loose": -3 },
  shoulder: { "too-tight": 1.5, "too-loose": -1.5 },
  sleeve: { "too-tight": 1, "too-loose": -1, "too-short": 2.5, "too-long": -2.5 },
  length: { "too-short": 2.5, "too-long": -2 },
  waist: { "too-tight": 2.5, "too-loose": -2 },
  hip: { "too-tight": 2.5, "too-loose": -2 },
  inseam: { "too-short": 2.5, "too-long": -2 },
};

export interface MemorySummary {
  applied: boolean;
  entryCount: number;
  byDimension: Partial<Record<Dimension, number>>;
  reasons: string[];
  /** Friendly note such as "You previously preferred a slightly relaxed fit in similar products." */
  hint: string | null;
}

export function isFeedbackValueValid(dimension: Dimension, value: FeedbackValue): boolean {
  return value === "perfect" || MEMORY_DELTAS[dimension][value] !== undefined;
}

export function getMemoryAdjustments(
  segmentOfProduct: Segment,
  category: CategoryId,
  fitType: FitPref,
  memory: FeedbackEntry[],
): { values: Partial<Record<Dimension, number>>; summary: MemorySummary } {
  void segmentOfProduct;
  const def = CATEGORY_DEFS[category];
  const totals: Partial<Record<Dimension, number>> = {};
  const counts: Partial<Record<Dimension, number>> = {};
  let relevant = 0;
  const happyFits: FitPref[] = [];

  for (const entry of memory) {
    const entryDef = CATEGORY_DEFS[entry.category];
    if (!entryDef || entryDef.group !== def.group) continue;
    let weight = entry.category === category ? 1 : 0.35;
    if (entry.fitType === fitType) weight *= 1.15;
    relevant += 1;

    let anyIssue = false;
    let anyPerfect = false;
    for (const dimension of Object.keys(entry.feedback) as Dimension[]) {
      const value = entry.feedback[dimension];
      if (!value || !def.scored.includes(dimension)) continue;
      if (value === "perfect") {
        anyPerfect = true;
        continue;
      }
      const delta = MEMORY_DELTAS[dimension]?.[value];
      if (delta === undefined) continue;
      anyIssue = true;
      totals[dimension] = (totals[dimension] ?? 0) + delta * weight;
      counts[dimension] = (counts[dimension] ?? 0) + 1;
    }
    if (anyPerfect && !anyIssue) happyFits.push(entry.fitType);
  }

  const values: Partial<Record<Dimension, number>> = {};
  const reasons: string[] = [];
  (Object.keys(totals) as Dimension[]).forEach((dimension) => {
    const raw = totals[dimension] ?? 0;
    const clamped = Math.max(-MEMORY_LIMITS[dimension], Math.min(MEMORY_LIMITS[dimension], raw));
    const rounded = round1(clamped);
    if (Math.abs(rounded) < 0.05) return;
    values[dimension] = rounded;
    const n = counts[dimension] ?? 0;
    reasons.push(
      `${DIMENSION_LABELS[dimension]} feedback (${n} ${n === 1 ? "entry" : "entries"}) moved your target ${Math.abs(rounded)} cm toward ${rounded > 0 ? "more room" : "less room"}.`,
    );
  });

  let hint: string | null = null;
  if (happyFits.length > 0) {
    const tally = new Map<FitPref, number>();
    happyFits.forEach((fit) => tally.set(fit, (tally.get(fit) ?? 0) + 1));
    const [bestFit] = [...tally.entries()].sort((a, b) => b[1] - a[1])[0];
    const phrase = bestFit === "relaxed" ? "a slightly relaxed" : bestFit === "oversized" ? "an oversized" : `a ${FIT_PREF_LABELS[bestFit].toLowerCase()}`;
    hint = `You previously preferred ${phrase} fit in similar products.`;
  }

  return {
    values,
    summary: { applied: reasons.length > 0, entryCount: relevant, byDimension: values, reasons, hint },
  };
}

/* ---------- Targets and scoring ---------- */

interface Target {
  dimension: Dimension;
  bodyCm: number | null;
  targetCm: number;
  basis: "measured" | "height-guide";
}

function buildTargets(
  measurements: Measurements,
  def: CategoryDef,
  segment: Segment,
  pref: FitPref,
  adjustments: Partial<Record<Dimension, number>>,
): Target[] {
  const ease = easeFor(segment, def.id, pref);
  const targets: Target[] = [];
  for (const dimension of def.scored) {
    const adj = adjustments[dimension] ?? 0;
    if (dimension === "length") {
      const factor = LENGTH_FACTOR[def.id];
      if (factor === undefined || measurements.heightCm === undefined) continue;
      targets.push({
        dimension,
        bodyCm: null,
        targetCm: round1(measurements.heightCm * factor + (ease.length ?? 0) + adj),
        basis: "height-guide",
      });
      continue;
    }
    const key = BODY_KEY[dimension];
    const body = key ? measurements[key] : undefined;
    if (body === undefined) continue;
    targets.push({ dimension, bodyCm: body, targetCm: round1(body + (ease[dimension] ?? 0) + adj), basis: "measured" });
  }
  return targets;
}

function passesSafetyFloor(dimension: Dimension, bodyCm: number | null, garmentCm: number, stretch: boolean): boolean {
  if (bodyCm === null || stretch) return true;
  if (dimension === "chest") return garmentCm >= bodyCm + 2;
  if (dimension === "waist") return garmentCm >= bodyCm + 0.5;
  if (dimension === "hip") return garmentCm >= bodyCm + 0.5;
  if (dimension === "shoulder") return garmentCm >= bodyCm - 0.5;
  return true;
}

export type Compatibility = "High" | "Medium" | "Low";

export function compatibilityFromPercent(percent: number): Compatibility {
  return percent >= 85 ? "High" : percent >= 65 ? "Medium" : "Low";
}

export function overallCompatibility(score: number): Compatibility {
  return score >= 85 ? "High" : score >= 70 ? "Medium" : "Low";
}

export interface DimResult {
  dimension: Dimension;
  label: string;
  bodyCm: number | null;
  targetCm: number;
  garmentCm: number;
  differenceCm: number;
  matchPercent: number;
  compatibility: Compatibility;
  status: "tight" | "close" | "roomy";
  basis: "measured" | "height-guide";
}

export interface UnivEvaluation {
  size: string;
  fitScore: number;
  dims: DimResult[];
  coveredWeight: number;
  isBest: boolean;
  isAlternative: boolean;
}

export interface VerificationInfo {
  status: VerificationStatus;
  label: string;
  source: string;
  lastVerifiedAt: string | null;
  lastCheckedAt: string;
}

export interface UnivRecommendation {
  available: true;
  productId: string;
  segment: Segment;
  category: CategoryId;
  recommendedSize: string;
  alternativeSize: string | null;
  /** 0–100 compatibility between your measurements and the garment. NOT a probability of fit. */
  fitScore: number;
  compatibility: Compatibility;
  headline: string;
  dimensions: DimResult[];
  evaluations: UnivEvaluation[];
  verification: VerificationInfo;
  explanation: string;
  sizeNote: string | null;
  memory: MemorySummary;
  missingMeasurements: string[];
  coverage: number;
  usesHeightGuide: boolean;
  crossSegmentNote: string | null;
}

export interface UnivUnavailable {
  available: false;
  productId: string;
  reason: string;
  needs: string[];
  verification: VerificationInfo;
}

export type UnivResult = UnivRecommendation | UnivUnavailable;

export const NOT_ENOUGH_INFO = "Not enough information to recommend a reliable size.";

function verificationInfo(product: UProduct): VerificationInfo {
  return {
    status: product.verificationStatus,
    label: VERIFICATION_LABELS[product.verificationStatus],
    source: product.measurementSource,
    lastVerifiedAt: product.lastVerifiedAt,
    lastCheckedAt: product.lastCheckedAt,
  };
}

function listLabels(labels: string[]): string {
  if (labels.length <= 1) return labels[0] ?? "";
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

function cap(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Which required measurements are missing for a category. Used by the UI to explain what to add. */
export function missingEssentials(member: Pick<Member, "measurements" | "segment">, category: CategoryId): string[] {
  const def = CATEGORY_DEFS[category];
  return ESSENTIAL_KEYS[def.group]
    .filter((key) => member.measurements[key] === undefined)
    .map((key) => measurementLabel(key, member.segment));
}

export function recommendForProduct(member: Member, product: UProduct, memory: FeedbackEntry[] = []): UnivResult {
  const def = CATEGORY_DEFS[product.category];
  const verification = verificationInfo(product);
  const sizes = Object.keys(product.sizeChart).filter((size) => product.availableSizes.length === 0 || product.availableSizes.includes(size));

  if (sizes.length === 0) {
    return { available: false, productId: product.id, reason: "No garment measurements are available for this product. FITVERSE will not guess a size.", needs: [], verification };
  }

  const missing = missingEssentials(member, product.category);
  if (missing.length > 0) {
    return { available: false, productId: product.id, reason: NOT_ENOUGH_INFO, needs: missing, verification };
  }

  const mem = getMemoryAdjustments(product.segment, product.category, product.fitType, memory);
  const targets = buildTargets(member.measurements, def, member.segment, member.fitPreference, mem.values);
  const hasMeasuredTarget = targets.some((t) => t.basis === "measured");
  if (!hasMeasuredTarget) {
    return { available: false, productId: product.id, reason: NOT_ENOUGH_INFO, needs: missingEssentials(member, product.category), verification };
  }

  const totalScoredWeight = def.scored.reduce((sum, d) => sum + DIMENSION_WEIGHTS[d], 0);
  const stretch = def.stretch === true;

  const evaluated: UnivEvaluation[] = [];
  for (const size of sizes) {
    const spec = product.sizeChart[size];
    const dims: DimResult[] = [];
    let weighted = 0;
    let weightCovered = 0;
    for (const target of targets) {
      const garment = spec[target.dimension];
      if (typeof garment !== "number") continue;
      const difference = round1(garment - target.targetCm);
      let match = 100 * Math.exp(-0.5 * Math.pow(difference / DIMENSION_SIGMA[target.dimension], 2));
      if (!passesSafetyFloor(target.dimension, target.bodyCm, garment, stretch)) match *= 0.55;
      const threshold = CLOSE_THRESHOLD[target.dimension];
      const status: DimResult["status"] = difference > threshold ? "roomy" : difference < -threshold ? "tight" : "close";
      const weight = DIMENSION_WEIGHTS[target.dimension];
      weighted += weight * match;
      weightCovered += weight;
      dims.push({
        dimension: target.dimension,
        label: target.dimension === "chest" ? measurementLabel("chestCm", member.segment) : DIMENSION_LABELS[target.dimension],
        bodyCm: target.bodyCm,
        targetCm: target.targetCm,
        garmentCm: round1(garment),
        differenceCm: difference,
        matchPercent: Math.round(match),
        compatibility: compatibilityFromPercent(match),
        status,
        basis: target.basis,
      });
    }
    if (weightCovered === 0 || !dims.some((d) => d.basis === "measured")) continue;
    evaluated.push({ size, fitScore: round1(weighted / weightCovered), dims, coveredWeight: weightCovered, isBest: false, isAlternative: false });
  }

  if (evaluated.length === 0) {
    return { available: false, productId: product.id, reason: "This product's size chart does not contain measurements for your body dimensions.", needs: [], verification };
  }

  const order = new Map(sizes.map((size, index) => [size, index]));
  const roomy = member.fitPreference === "relaxed" || member.fitPreference === "oversized";
  const ranked = [...evaluated].sort((a, b) => {
    if (Math.abs(b.fitScore - a.fitScore) < 0.05) {
      const ao = order.get(a.size) ?? 0;
      const bo = order.get(b.size) ?? 0;
      return roomy ? bo - ao : ao - bo;
    }
    return b.fitScore - a.fitScore;
  });

  const best = ranked[0];
  const alt = ranked[1] ?? null;
  best.isBest = true;
  if (alt) alt.isAlternative = true;

  const margin = alt ? round1(best.fitScore - alt.fitScore) : 100;
  const between = alt !== null && margin < 3;
  const coverage = Math.min(1, best.coveredWeight / totalScoredWeight);
  const fitScore = Math.max(1, Math.min(99, Math.round(best.fitScore)));

  const missingOptional: string[] = [];
  for (const dimension of def.scored) {
    const key = BODY_KEY[dimension];
    if (key && member.measurements[key] === undefined) missingOptional.push(measurementLabel(key, member.segment));
  }

  const close = best.dims.filter((d) => d.status === "close").map((d) => d.label.toLowerCase());
  const tight = best.dims.filter((d) => d.status === "tight").map((d) => d.label.toLowerCase());
  const roomyDims = best.dims.filter((d) => d.status === "roomy").map((d) => d.label.toLowerCase());
  const usesHeightGuide = best.dims.some((d) => d.basis === "height-guide");

  const headline = `Size ${best.size} is your closest match based on the available product measurements.`;
  const parts: string[] = [headline];
  if (close.length) parts.push(`${cap(listLabels(close))} ${close.length === 1 ? "is" : "are"} close to your ${FIT_PREF_LABELS[member.fitPreference].toLowerCase()} fit target.`);
  if (tight.length) parts.push(`${cap(listLabels(tight))} ${tight.length === 1 ? "runs" : "run"} tighter than your target.`);
  if (roomyDims.length) parts.push(`${cap(listLabels(roomyDims))} ${roomyDims.length === 1 ? "gives" : "give"} a little extra room.`);
  if (usesHeightGuide) parts.push("Length is compared with a height-based guide, not a body measurement.");
  if (mem.summary.applied) parts.push("Fit Memory adjusted your targets from earlier feedback. Your body measurements were not changed.");
  if (mem.summary.hint) parts.push(mem.summary.hint);
  if (missingOptional.length) parts.push(`Add ${listLabels(missingOptional)} for a more complete comparison.`);
  if (product.verificationStatus === "demo") parts.push("This uses sample demo garment data, so treat it as an estimate, not an official brand recommendation.");
  if (product.verificationStatus === "pending") parts.push("These garment measurements are pending verification, so the result is provisional.");

  let sizeNote: string | null = null;
  if (between && alt) {
    const bi = order.get(best.size) ?? 0;
    const ai = order.get(alt.size) ?? 0;
    sizeNote = `You sit between ${best.size} and ${alt.size}. ${best.size} scores slightly closer; choose ${alt.size} if you want ${ai > bi ? "extra room" : "a closer fit"}.`;
  } else if (alt) {
    sizeNote = `Closest alternative: ${alt.size} (compatibility ${Math.round(alt.fitScore)}/100).`;
  }

  const crossSegmentNote =
    product.segment !== member.segment && product.segment !== "unisex" && member.segment !== "unisex"
      ? `This product is listed under ${product.segment}. It was compared using ${member.name}'s measurements only.`
      : null;

  return {
    available: true,
    productId: product.id,
    segment: product.segment,
    category: product.category,
    recommendedSize: best.size,
    alternativeSize: alt?.size ?? null,
    fitScore,
    compatibility: overallCompatibility(fitScore),
    headline,
    dimensions: best.dims,
    evaluations: evaluated.map((e) => ({ ...e })),
    verification,
    explanation: parts.join(" "),
    sizeNote,
    memory: mem.summary,
    missingMeasurements: missingOptional,
    coverage: Math.round(coverage * 100),
    usesHeightGuide,
    crossSegmentNote,
  };
}

export interface RankedProduct {
  product: UProduct;
  result: UnivResult;
}

/** Rank products by compatibility with a member. Unavailable results sink to the end. */
export function rankProducts(member: Member, products: UProduct[], memory: FeedbackEntry[] = []): RankedProduct[] {
  const rows = products.map((product) => ({ product, result: recommendForProduct(member, product, memory) }));
  return rows.sort((a, b) => {
    const as = a.result.available ? a.result.fitScore : -1;
    const bs = b.result.available ? b.result.fitScore : -1;
    return bs - as;
  });
}

export function formatDifference(value: number): string {
  const rounded = round1(value);
  if (rounded === 0) return "0 cm";
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)} cm`;
}
