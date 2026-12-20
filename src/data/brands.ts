import {
  ALPHA_SIZES,
  CATEGORIES,
  isTopCategory,
  NUMERIC_SIZES,
  type Brand,
  type Category,
  type SizeSpec,
} from "@/lib/types";

/**
 * DEMO BRAND SIZE DATABASE
 * ------------------------
 * Every number in this file is sample data created for the FITVERSE demo.
 * None of it is an official brand size chart. Brand names identify the
 * sizing systems being compared; they do not imply partnership or endorsement.
 *
 * To add a verified chart, add a record to a separate verified dataset and
 * set `verificationStatus: "verified"` on the product. The recommendation
 * engine only reads garment measurements from the product, never from brand
 * names, so no engine change is required.
 */

export const BRANDS: Brand[] = [
  {
    id: "hm",
    name: "H&M",
    monogram: "H&M",
    origin: "Global",
    positioning: "Everyday high-street basics",
    alphaSizes: [...ALPHA_SIZES],
    numericSizes: ["28", "30", "32", "34", "36"],
    offsets: { chest: 0, shoulder: 0, length: 0, waist: 0, hip: 0, inseam: 0 },
  },
  {
    id: "zara",
    name: "Zara",
    monogram: "ZR",
    origin: "Global",
    positioning: "Trim, fashion-led cuts",
    alphaSizes: ["XS", "S", "M", "L", "XL"],
    numericSizes: ["28", "30", "32", "34", "36"],
    offsets: { chest: -2, shoulder: -0.6, length: 1.2, waist: -1, hip: -1.2, inseam: 0.5 },
  },
  {
    id: "nike",
    name: "Nike",
    monogram: "NK",
    origin: "Global",
    positioning: "Sportswear with a roomier upper body",
    alphaSizes: ["S", "M", "L", "XL", "XXL"],
    numericSizes: ["28", "30", "32", "34", "36", "38"],
    offsets: { chest: 4, shoulder: 0.8, length: 1, waist: 1, hip: 1, inseam: 0 },
  },
  {
    id: "adidas",
    name: "Adidas",
    monogram: "AD",
    origin: "Global",
    positioning: "Relaxed performance staples",
    alphaSizes: [...ALPHA_SIZES],
    numericSizes: ["28", "30", "32", "34", "36", "38"],
    offsets: { chest: 2, shoulder: 0.4, length: 0.6, waist: 0, hip: 0.5, inseam: 0 },
  },
  {
    id: "levis",
    name: "Levi's",
    monogram: "LV",
    origin: "Global",
    positioning: "Denim-first, true-to-waist sizing",
    alphaSizes: [...ALPHA_SIZES],
    numericSizes: ["28", "30", "32", "34", "36", "38"],
    offsets: { chest: 2, shoulder: 0.3, length: 0, waist: 0.5, hip: 0.5, inseam: 1.2 },
  },
  {
    id: "uniqlo",
    name: "Uniqlo",
    monogram: "UQ",
    origin: "Global",
    positioning: "Minimal, consistent basics",
    alphaSizes: [...ALPHA_SIZES],
    numericSizes: ["28", "30", "32", "34", "36", "38"],
    offsets: { chest: 0, shoulder: -0.2, length: -0.6, waist: 0, hip: 0, inseam: 0.2 },
  },
  {
    id: "puma",
    name: "Puma",
    monogram: "PM",
    origin: "Global",
    positioning: "Sport-lifestyle, mid-roomy cuts",
    alphaSizes: ["S", "M", "L", "XL", "XXL"],
    numericSizes: ["28", "30", "32", "34", "36", "38"],
    offsets: { chest: 1, shoulder: 0.2, length: 0.5, waist: 0, hip: 0.2, inseam: 0 },
  },
  {
    id: "rare-rabbit",
    name: "Rare Rabbit",
    monogram: "RR",
    origin: "India",
    positioning: "Contemporary smart-casual",
    alphaSizes: [...ALPHA_SIZES],
    numericSizes: ["28", "30", "32", "34", "36", "38"],
    offsets: { chest: -1, shoulder: -0.3, length: 0.5, waist: -0.5, hip: -0.5, inseam: 0 },
  },
  {
    id: "snitch",
    name: "Snitch",
    monogram: "SN",
    origin: "India",
    positioning: "Slim, trend-led silhouettes",
    alphaSizes: ["S", "M", "L", "XL", "XXL"],
    numericSizes: ["28", "30", "32", "34", "36"],
    offsets: { chest: -3, shoulder: -1, length: 0, waist: -1, hip: -1.2, inseam: 0 },
  },
  {
    id: "bewakoof",
    name: "Bewakoof",
    monogram: "BW",
    origin: "India",
    positioning: "Casual streetwear and oversized tees",
    alphaSizes: [...ALPHA_SIZES],
    numericSizes: ["28", "30", "32", "34", "36", "38"],
    offsets: { chest: 1.5, shoulder: 0.2, length: 0, waist: 0, hip: 0.3, inseam: 0 },
  },
];

export const BRAND_MAP: Record<string, Brand> = Object.fromEntries(
  BRANDS.map((brand) => [brand.id, brand]),
);

export function getBrand(brandId: string): Brand | undefined {
  return BRAND_MAP[brandId];
}

export function getBrandSizes(brandId: string, category: Category): string[] {
  const brand = getBrand(brandId);
  if (!brand) return [];
  return isTopCategory(category) ? brand.alphaSizes : brand.numericSizes;
}

/**
 * Sample base garment measurements (cm) for a regular-fit label before
 * brand-specific offsets are applied.
 */
const TOP_BASE: Record<
  "T-Shirts" | "Shirts" | "Hoodies",
  { chest: number[]; shoulder: number[]; length: number[] }
> = {
  "T-Shirts": {
    chest: [96, 100, 104, 109, 114, 119],
    shoulder: [41.5, 43, 44.5, 46, 47.5, 49],
    length: [64, 66.5, 69, 71.5, 73.5, 75.5],
  },
  Shirts: {
    chest: [97, 101, 105, 110, 115, 120],
    shoulder: [41.8, 43.3, 44.8, 46.3, 47.8, 49.3],
    length: [69, 71.5, 74, 76.3, 78.3, 80.3],
  },
  Hoodies: {
    chest: [98, 102, 106, 111, 116, 121],
    shoulder: [42, 43.5, 45, 46.5, 48, 49.5],
    length: [65, 67.5, 70, 72.5, 74.5, 76.5],
  },
};

const BOTTOM_BASE = {
  waist: [74, 79, 84, 89, 94.5, 100],
  hip: [96, 101, 106, 111, 116, 121.5],
  inseam: [76, 77.5, 79, 80, 81, 82],
};

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function buildBrandBaseSpec(brandId: string, category: Category, size: string): SizeSpec | null {
  const brand = getBrand(brandId);
  if (!brand) return null;

  if (isTopCategory(category)) {
    const index = (ALPHA_SIZES as readonly string[]).indexOf(size);
    if (index < 0 || !brand.alphaSizes.includes(size)) return null;
    const base = TOP_BASE[category as "T-Shirts" | "Shirts" | "Hoodies"];
    return {
      chest: round1(base.chest[index] + brand.offsets.chest),
      shoulder: round1(base.shoulder[index] + brand.offsets.shoulder),
      length: round1(base.length[index] + brand.offsets.length),
    };
  }

  const index = (NUMERIC_SIZES as readonly string[]).indexOf(size);
  if (index < 0 || !brand.numericSizes.includes(size)) return null;
  return {
    waist: round1(BOTTOM_BASE.waist[index] + brand.offsets.waist),
    hip: round1(BOTTOM_BASE.hip[index] + brand.offsets.hip),
    inseam: round1(BOTTOM_BASE.inseam[index] + brand.offsets.inseam),
  };
}

export function getBrandBaseChart(brandId: string, category: Category): Array<{ size: string; spec: SizeSpec }> {
  return getBrandSizes(brandId, category)
    .map((size) => ({ size, spec: buildBrandBaseSpec(brandId, category, size) }))
    .filter((entry): entry is { size: string; spec: SizeSpec } => entry.spec !== null);
}

export function brandSupportsCategory(_brandId: string, category: Category): boolean {
  return CATEGORIES.includes(category);
}

export const DEMO_DATA_LAST_CHECKED = "2026-12-18";
