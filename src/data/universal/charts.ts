import {
  CATEGORY_DEFS,
  type CategoryId,
  type FitPref,
  type GarmentSpec,
  type Segment,
  type SizeChart,
} from "../../lib/universal/types";
import { round1 } from "../../lib/universal/units";
import { BRAND_OFFSETS } from "./brands";

/**
 * SAMPLE BASE GARMENT CHARTS
 * --------------------------
 * Flat garment measurements (cm) for a regular fit, before brand and fit
 * offsets. These are illustrative FITVERSE sample numbers. They are NOT
 * official measurements from any brand.
 */

interface BaseChart {
  sizes: string[];
  chest?: number[];
  shoulder?: number[];
  sleeve?: number[];
  length?: number[];
  waist?: number[];
  hip?: number[];
  inseam?: number[];
}

/** Brand offsets are amplified so cross-brand size differences are realistic (vanity sizing, slim vs. roomy cuts). */
const AMP = 1.8;

const ALPHA = ["XS", "S", "M", "L", "XL", "XXL"];
const NUMERIC_MEN = ["28", "30", "32", "34", "36", "38"];
const NUMERIC_WOMEN = ["26", "28", "30", "32", "34", "36"];
const KIDS_SIZES = ["2-3Y", "3-4Y", "4-5Y", "5-6Y", "6-7Y", "7-8Y", "8-9Y", "9-10Y", "10-11Y", "11-12Y", "12-13Y", "13-14Y", "14-15Y", "15-16Y", "16-17Y"];
const BABY_SIZES = ["0-3M", "3-6M", "6-9M", "9-12M", "12-18M", "18-24M"];

export const KIDS_SIZE_HEIGHT_CM = [98, 104, 110, 116, 122, 128, 134, 140, 146, 152, 158, 164, 170, 174, 178];
export const BABY_SIZE_HEIGHT_CM = [62, 68, 74, 80, 86, 92];

const MEN_TOP: BaseChart = {
  sizes: ALPHA,
  chest: [96, 100, 104, 109, 114, 119],
  shoulder: [41.5, 43, 44.5, 46, 47.5, 49],
  sleeve: [60, 61.5, 63, 64.5, 66, 67.5],
  length: [64, 66.5, 69, 71.5, 73.5, 75.5],
};
const UNISEX_TOP: BaseChart = {
  sizes: ALPHA,
  chest: [94, 99, 104, 110, 116, 122],
  shoulder: [42, 44, 46, 48, 50, 52],
  sleeve: [60.5, 62, 63.5, 65, 66.5, 68],
  length: [66, 69, 72, 75, 78, 80],
};
const WOMEN_TOP: BaseChart = {
  sizes: ALPHA,
  chest: [88, 92, 96, 102, 108, 114],
  shoulder: [36, 37.2, 38.4, 39.8, 41.2, 42.6],
  sleeve: [56, 57, 58, 59, 60, 61],
  length: [57, 59, 61, 63, 65, 67],
};
const MEN_BOTTOM: BaseChart = {
  sizes: NUMERIC_MEN,
  waist: [74, 79, 84, 89, 94.5, 100],
  hip: [96, 101, 106, 111, 116, 121.5],
  inseam: [76, 77.5, 79, 80, 81, 82],
};
const WOMEN_BOTTOM: BaseChart = {
  sizes: NUMERIC_WOMEN,
  waist: [68, 73, 78, 83, 88, 93],
  hip: [92, 97, 102, 107, 112, 117],
  inseam: [75, 76, 77, 78, 79, 80],
};
const UNISEX_JOGGER: BaseChart = {
  sizes: ALPHA,
  waist: [70, 76, 82, 88, 94, 100],
  hip: [96, 102, 108, 114, 120, 126],
  inseam: [74, 76, 78, 80, 82, 84],
};
const WOMEN_DRESS: BaseChart = {
  sizes: ALPHA,
  chest: [86, 90, 94, 100, 106, 112],
  waist: [70, 74, 78, 84, 90, 96],
  hip: [92, 96, 100, 106, 112, 118],
  length: [88, 90, 92, 94, 96, 98],
};
const KIDS_TOPBOTTOM: BaseChart = {
  sizes: KIDS_SIZES,
  chest: [58, 60, 62, 64, 66, 68, 71, 74, 77, 80, 84, 88, 92, 95, 98],
  shoulder: [26, 27.5, 29, 30.5, 32, 33.5, 35, 36.5, 38, 39.5, 41, 42.5, 44, 45.5, 47],
  sleeve: [38, 41, 44, 47, 50, 53, 56, 59, 62, 64, 66, 68, 70, 72, 74],
  length: [38, 40, 42, 44, 46, 48, 51, 54, 57, 60, 63, 66, 68, 70, 72],
  waist: [54, 55, 56, 58, 60, 62, 64, 66, 68, 70, 72, 74, 76, 78, 80],
  hip: [60, 62, 64, 66, 69, 72, 75, 78, 82, 86, 90, 94, 97, 100, 103],
  inseam: [42, 46, 50, 54, 58, 62, 66, 70, 74, 78, 82, 85, 88, 90, 92],
};
const BABY: BaseChart = {
  sizes: BABY_SIZES,
  chest: [44, 46, 48, 50, 52, 54],
  shoulder: [20, 21, 22, 23, 24, 25.5],
  sleeve: [20, 22, 24, 26, 28, 30],
  length: [36, 39, 42, 45, 48, 51],
  waist: [44, 45, 46, 47, 48, 50],
  hip: [46, 48, 50, 52, 54, 56],
  inseam: [18, 21, 24, 27, 30, 33],
};
const ROMPER_LENGTH = [48, 52, 56, 60, 64, 68];

/** Sizes each brand carries. Keeps charts realistic and different per brand. */
const BRAND_SIZE_SUBSET: Record<string, { alpha: string[]; men: string[]; women: string[] }> = {
  hm: { alpha: ALPHA, men: NUMERIC_MEN.slice(0, 5), women: NUMERIC_WOMEN.slice(0, 5) },
  zara: { alpha: ["XS", "S", "M", "L", "XL"], men: NUMERIC_MEN.slice(0, 5), women: NUMERIC_WOMEN.slice(0, 5) },
  nike: { alpha: ["S", "M", "L", "XL", "XXL"], men: NUMERIC_MEN, women: NUMERIC_WOMEN },
  adidas: { alpha: ALPHA, men: NUMERIC_MEN, women: NUMERIC_WOMEN },
  levis: { alpha: ALPHA, men: NUMERIC_MEN, women: NUMERIC_WOMEN },
  uniqlo: { alpha: ["XS", "S", "M", "L", "XL", "XXL"], men: NUMERIC_MEN, women: NUMERIC_WOMEN },
  puma: { alpha: ["S", "M", "L", "XL", "XXL"], men: NUMERIC_MEN.slice(1), women: NUMERIC_WOMEN.slice(1) },
  "rare-rabbit": { alpha: ["S", "M", "L", "XL", "XXL"], men: NUMERIC_MEN.slice(0, 5), women: NUMERIC_WOMEN },
  snitch: { alpha: ["S", "M", "L", "XL", "XXL"], men: NUMERIC_MEN.slice(0, 5), women: NUMERIC_WOMEN },
  bewakoof: { alpha: ALPHA, men: NUMERIC_MEN.slice(0, 5), women: NUMERIC_WOMEN.slice(0, 5) },
  biba: { alpha: ["XS", "S", "M", "L", "XL", "XXL"], men: NUMERIC_MEN, women: NUMERIC_WOMEN },
  firstcry: { alpha: ALPHA, men: NUMERIC_MEN, women: NUMERIC_WOMEN },
  bata: { alpha: ALPHA, men: NUMERIC_MEN, women: NUMERIC_WOMEN },
  campus: { alpha: ALPHA, men: NUMERIC_MEN, women: NUMERIC_WOMEN },
};

function baseFor(segment: Segment, category: CategoryId): BaseChart | null {
  const def = CATEGORY_DEFS[category];
  if (segment === "kids") {
    if (def.group === "baby") return BABY;
    return KIDS_TOPBOTTOM;
  }
  if (def.group === "dress") return segment === "women" ? WOMEN_DRESS : null;
  if (def.group === "top") return segment === "women" ? WOMEN_TOP : segment === "unisex" ? UNISEX_TOP : MEN_TOP;
  // bottoms
  if (segment === "unisex") return category === "joggers" ? UNISEX_JOGGER : null;
  if (category === "joggers") return UNISEX_JOGGER;
  return segment === "women" ? WOMEN_BOTTOM : MEN_BOTTOM;
}

export type FitOffsets = Partial<Record<keyof Omit<GarmentSpec, never>, number>>;

/** How much each fit style adds to a regular-fit garment, per garment group (cm). */
const FIT_OFFSETS = {
  top: {
    slim: { chest: -5, shoulder: -1, sleeve: -0.5, length: -1.5 },
    regular: {},
    relaxed: { chest: 4, shoulder: 1.5, sleeve: 1, length: 1 },
    oversized: { chest: 9, shoulder: 3, sleeve: 2, length: 2.5 },
  },
  bottom: {
    slim: { waist: -1, hip: -3, inseam: 0 },
    regular: {},
    relaxed: { waist: 1.5, hip: 4, inseam: 0.5 },
    oversized: { waist: 2.5, hip: 7, inseam: 1 },
  },
  dress: {
    slim: { chest: -3, waist: -3, hip: -3, length: 0 },
    regular: {},
    relaxed: { chest: 3, waist: 4, hip: 4, length: 1 },
    oversized: { chest: 7, waist: 8, hip: 8, length: 2 },
  },
  baby: {
    slim: { chest: -2, waist: -1, length: 0 },
    regular: {},
    relaxed: { chest: 2, waist: 1.5, length: 1 },
    oversized: { chest: 4, waist: 3, length: 2 },
  },
} as const;

export function brandSizeLabels(brandId: string, segment: Segment, category: CategoryId): string[] {
  const base = baseFor(segment, category);
  if (!base) return [];
  if (segment === "kids") return base.sizes;
  const subset = BRAND_SIZE_SUBSET[brandId];
  if (!subset) return base.sizes;
  const def = CATEGORY_DEFS[category];
  if (def.group === "bottom" && category !== "joggers") {
    return segment === "women" ? subset.women : subset.men;
  }
  return subset.alpha.filter((s) => base.sizes.includes(s));
}

export function supportsCategory(segment: Segment, category: CategoryId): boolean {
  return baseFor(segment, category) !== null;
}

/** Brand base chart for a category with regular fit (used by the size translator). */
export function brandBaseChart(brandId: string, segment: Segment, category: CategoryId): SizeChart {
  return buildChart(brandId, segment, category, "regular");
}

export function buildChart(brandId: string, segment: Segment, category: CategoryId, fit: FitPref): SizeChart {
  const base = baseFor(segment, category);
  const offsets = BRAND_OFFSETS[brandId];
  if (!base || !offsets) return {};
  const def = CATEGORY_DEFS[category];
  const fitOffsets = FIT_OFFSETS[def.group][fit] as Record<string, number>;
  const labels = brandSizeLabels(brandId, segment, category);
  const chart: SizeChart = {};
  const isKidsLike = segment === "kids";
  const kidsFactor = isKidsLike ? 0.6 : 1; // brand offsets are smaller on small garments

  for (const size of labels) {
    const i = base.sizes.indexOf(size);
    if (i < 0) continue;
    const spec: GarmentSpec = {};
    const pick = (arr: number[] | undefined) => (arr ? arr[i] : undefined);

    if (def.group === "top" || def.group === "baby" || def.group === "dress") {
      const c = pick(base.chest);
      if (c !== undefined) spec.chest = round1(c + (offsets.upper * AMP) * kidsFactor + (fitOffsets.chest ?? 0));
      const s = pick(base.shoulder);
      if (s !== undefined && def.group !== "dress") spec.shoulder = round1(s + (offsets.shoulder * AMP) * kidsFactor + (fitOffsets.shoulder ?? 0));
      const sl = pick(base.sleeve);
      if (sl !== undefined && def.group === "top") spec.sleeve = round1(sl + (fitOffsets.sleeve ?? 0));
      let len = pick(base.length);
      if (category === "rompers") len = ROMPER_LENGTH[i];
      if (len !== undefined) {
        let adj = category === "jackets" ? 2 : category === "hoodies" || category === "sweatshirts" ? 0.5 : 0;
        if (category === "tops" && fit === "slim") adj -= 4; // slim women's tops run cropped
        spec.length = round1(len + offsets.length * kidsFactor + (fitOffsets.length ?? 0) + adj);
      }
      if (category === "jackets" && spec.chest !== undefined) spec.chest = round1(spec.chest + 4);
      if (category === "hoodies" || category === "sweatshirts") if (spec.chest !== undefined) spec.chest = round1(spec.chest + 2);
      if (def.group === "dress" || def.group === "baby") {
        const w = pick(base.waist);
        if (w !== undefined) spec.waist = round1(w + (offsets.lower * AMP) * kidsFactor + (fitOffsets.waist ?? 0));
      }
      if (def.group === "dress") {
        const h = pick(base.hip);
        if (h !== undefined) spec.hip = round1(h + (offsets.lower * AMP) * kidsFactor + (fitOffsets.hip ?? 0));
      }
    } else {
      // bottoms
      let w = pick(base.waist);
      let h = pick(base.hip);
      let ins = pick(base.inseam);
      if (w !== undefined) {
        if (def.stretch) w -= 14;
        spec.waist = round1(w + (offsets.lower * AMP) * kidsFactor + (fitOffsets.waist ?? 0));
      }
      if (h !== undefined) {
        if (def.stretch) h -= 14;
        spec.hip = round1(h + (offsets.lower * AMP) * kidsFactor + (fitOffsets.hip ?? 0));
      }
      if (ins !== undefined) {
        if (category === "shorts") ins = 20 + i * 0.8;
        spec.inseam = round1(ins + offsets.inseam * kidsFactor + (fitOffsets.inseam ?? 0));
      }
      if (category === "skirts") {
        spec.length = round1(55 + i * 1.5);
        delete spec.inseam;
      }
      void def;
    }
    chart[size] = spec;
  }
  return chart;
}
