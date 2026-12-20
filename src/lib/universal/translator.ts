import { CATEGORY_DEFS, SEGMENT_CATEGORIES, type CategoryId, type Dimension, type FitPref, type Segment, type SizeChart, type VerificationStatus } from "./types";
import { compatibilityFromPercent, DIMENSION_LABELS, DIMENSION_WEIGHTS, type Compatibility } from "./engine";
import { round1 } from "./units";
import { brandBaseChart, supportsCategory } from "../../data/universal/charts";
import { UBRAND_MAP } from "../../data/universal/brands";
import { PRODUCTS } from "../../data/universal/catalog";

const CLOTHING_BRANDS = new Set(PRODUCTS.map((p) => `${p.brandId}|${p.segment}`));

/**
 * SIZE TRANSLATOR
 * ---------------
 * Compares one brand's size with every size of another brand using garment
 * measurements. Identical labels never imply identical fit: the same label
 * can differ by several centimetres between brands.
 */

const SIGMA: Record<Dimension, number> = { chest: 5.5, shoulder: 2.2, sleeve: 2.2, length: 3.2, waist: 3.5, hip: 4, inseam: 2.5 };

export interface TranslationDimension {
  dimension: Dimension;
  label: string;
  fromCm: number;
  toCm: number;
  differenceCm: number;
  compatibility: Compatibility;
  matchPercent: number;
}

export interface TranslationCandidate {
  size: string;
  score: number;
  dimensions: TranslationDimension[];
}

export interface Translation {
  ok: true;
  segment: Segment;
  category: CategoryId;
  fromBrandId: string;
  fromSize: string;
  toBrandId: string;
  best: TranslationCandidate;
  alternative: TranslationCandidate | null;
  sameLabel: boolean;
  sameLabelCaution: string | null;
  headline: string;
  dataStatus: VerificationStatus;
  dataQuality: string;
}

export interface TranslationError {
  ok: false;
  reason: string;
}

/** Brand charts in this project are sample data. A brand becomes "verified" only after a verified dataset exists. */
export function brandChartStatus(brandId: string): VerificationStatus {
  void brandId;
  return "demo";
}

export function translatorSizes(brandId: string, segment: Segment, category: CategoryId): string[] {
  return Object.keys(brandBaseChart(brandId, segment, category));
}

export function brandsFor(segment: Segment, category: CategoryId): string[] {
  return Object.keys(UBRAND_MAP).filter((id) => UBRAND_MAP[id].segments.includes(segment) && CLOTHING_BRANDS.has(`${id}|${segment}`) && translatorSizes(id, segment, category).length > 0);
}

export function translatorCategories(segment: Segment): CategoryId[] {
  return SEGMENT_CATEGORIES[segment].filter((c) => supportsCategory(segment, c));
}

function evaluate(fromChart: SizeChart, fromSize: string, toChart: SizeChart, toSize: string, dims: Dimension[]): TranslationCandidate | null {
  const from = fromChart[fromSize];
  const to = toChart[toSize];
  if (!from || !to) return null;
  const rows: TranslationDimension[] = [];
  let weighted = 0;
  let weight = 0;
  for (const dimension of dims) {
    const a = from[dimension];
    const b = to[dimension];
    if (typeof a !== "number" || typeof b !== "number") continue;
    const diff = round1(b - a);
    const match = 100 * Math.exp(-0.5 * Math.pow(diff / SIGMA[dimension], 2));
    weighted += DIMENSION_WEIGHTS[dimension] * match;
    weight += DIMENSION_WEIGHTS[dimension];
    rows.push({ dimension, label: DIMENSION_LABELS[dimension], fromCm: a, toCm: b, differenceCm: diff, matchPercent: Math.round(match), compatibility: compatibilityFromPercent(match) });
  }
  if (weight === 0) return null;
  return { size: toSize, score: Math.round(weighted / weight), dimensions: rows };
}

export function translateSize(input: {
  segment: Segment;
  category: CategoryId;
  fromBrandId: string;
  fromSize: string;
  toBrandId: string;
  fit?: FitPref;
}): Translation | TranslationError {
  const { segment, category, fromBrandId, fromSize, toBrandId } = input;
  const fromBrand = UBRAND_MAP[fromBrandId];
  const toBrand = UBRAND_MAP[toBrandId];
  if (!fromBrand || !toBrand) return { ok: false, reason: "Choose two supported brands." };
  if (!supportsCategory(segment, category) || !SEGMENT_CATEGORIES[segment].includes(category)) {
    return { ok: false, reason: "This category is not available for the selected collection." };
  }
  const fromChart = brandBaseChart(fromBrandId, segment, category);
  const toChart = brandBaseChart(toBrandId, segment, category);
  if (Object.keys(fromChart).length === 0 || Object.keys(toChart).length === 0) {
    return { ok: false, reason: "One of the brands has no sample chart for this category. FITVERSE will not guess one." };
  }
  if (!fromChart[fromSize]) return { ok: false, reason: `${fromBrand.name} has no size ${fromSize} in this category.` };

  const dims = CATEGORY_DEFS[category].scored.filter((d) => d !== "length" || fromChart[fromSize].length !== undefined);
  const candidates = Object.keys(toChart)
    .map((size) => evaluate(fromChart, fromSize, toChart, size, dims))
    .filter((c): c is TranslationCandidate => c !== null)
    .sort((a, b) => b.score - a.score);
  if (candidates.length === 0) return { ok: false, reason: "These charts share no measurements to compare." };

  const best = candidates[0];
  const alternative = candidates[1] ?? null;
  const sameLabel = best.size === fromSize;
  const sameLabelCheck = evaluate(fromChart, fromSize, toChart, fromSize, dims);
  let sameLabelCaution: string | null = null;
  if (toChart[fromSize]) {
    const labelDims = sameLabelCheck?.dimensions ?? [];
    const biggest = labelDims.slice().sort((a, b) => Math.abs(b.differenceCm) - Math.abs(a.differenceCm))[0];
    if (biggest && Math.abs(biggest.differenceCm) >= 1.5) {
      sameLabelCaution = `The same label (${fromSize}) is not the same fit: ${toBrand.name} ${fromSize} differs by ${biggest.differenceCm > 0 ? "+" : "−"}${Math.abs(biggest.differenceCm)} cm in ${biggest.label.toLowerCase()}.`;
    }
  }
  const status = brandChartStatus(fromBrandId) === brandChartStatus(toBrandId) ? brandChartStatus(fromBrandId) : "demo";

  return {
    ok: true,
    segment,
    category,
    fromBrandId,
    fromSize,
    toBrandId,
    best,
    alternative,
    sameLabel,
    sameLabelCaution,
    headline: `${fromBrand.name} ${fromSize} → ${toBrand.name} ${best.size} (estimated equivalent)`,
    dataStatus: status,
    dataQuality: status === "verified" ? "Both charts verified." : "Based on sample demo charts, not official brand charts. Treat it as an estimate.",
  };
}
