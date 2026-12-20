import { PRODUCTS as LEGACY_PRODUCTS } from "../products";
import {
  CATEGORY_DEFS,
  type CategoryId,
  type ColorFamily,
  type FitPref,
  type LengthFit,
  type Segment,
  type ShoeSize,
  type ShoeType,
  type ShoulderFit,
  type UProduct,
  type UShoe,
  type VerificationStatus,
} from "../../lib/universal/types";
import { footMmForUk, lastKindFor } from "../../lib/universal/footwear";
import { round1 } from "../../lib/universal/units";
import { buildChart } from "./charts";
import { BRAND_OFFSETS, UBRAND_MAP } from "./brands";
import { VERIFIED_PRODUCTS, VERIFIED_SHOES } from "./verified";

/**
 * DEMO CATALOG
 * ------------
 * Every product below is SAMPLE DEMO DATA created for FITVERSE. Garment and
 * shoe measurements are generated from transparent sample charts (see
 * charts.ts) plus brand and fit offsets. They are NOT official brand data.
 * A handful of records are marked "pending" to show the third status.
 *
 * To add official measurements, append records to `verified.ts` with
 * `verificationStatus: "verified"`, a `measurementSource` and a
 * `lastVerifiedAt` date. The engine reads measurements from the product only.
 */

export const DATA_CHECKED_ON = "2026-12-18";
const SAMPLE_SOURCE = "FITVERSE sample chart (illustrative, not an official brand chart)";
const PENDING_SOURCE = "FITVERSE sample chart; official brand chart not yet checked";

const COLORS: Record<string, [ColorFamily, string]> = {
  Black: ["Black", "#1B1A19"],
  White: ["White", "#F3F1EC"],
  Navy: ["Navy", "#1F2A44"],
  Blue: ["Blue", "#3D5A80"],
  Indigo: ["Blue", "#334E73"],
  Beige: ["Beige", "#CBBAA0"],
  Grey: ["Grey", "#939391"],
  Olive: ["Green", "#5B6B4A"],
  Green: ["Green", "#3F6B52"],
  Red: ["Red", "#A93232"],
  Pink: ["Pink", "#E3A1B4"],
  Brown: ["Beige", "#6B4F3A"],
};

function color(name: string): [string, ColorFamily, string] {
  const entry = COLORS[name] ?? COLORS.Black;
  return [name, entry[0], entry[1]];
}

type Tuple = [
  brand: string,
  segment: Segment,
  category: CategoryId,
  name: string,
  fit: FitPref,
  color: string,
  price: number,
  material: string,
  shoulderFit?: ShoulderFit,
  pending?: true,
];

const TEMPLATES: Tuple[] = [
  // ---------- WOMEN ----------
  ["hm", "women", "tops", "Ribbed Fitted Top", "slim", "Black", 799, "Cotton rib jersey"],
  ["hm", "women", "tshirts", "Oversized Printed Tee", "oversized", "White", 899, "Cotton jersey", "Dropped"],
  ["hm", "women", "dresses", "Wrap Midi Dress", "regular", "Navy", 2499, "Viscose crepe"],
  ["hm", "women", "jeans", "High-Waist Straight Jeans", "regular", "Indigo", 2299, "Cotton denim"],
  ["hm", "women", "leggings", "Soft Stretch Leggings", "slim", "Black", 999, "Stretch cotton"],
  ["zara", "women", "tops", "Cropped Satin Top", "slim", "Beige", 2290, "Satin"],
  ["zara", "women", "shirts", "Poplin Relaxed Shirt", "relaxed", "White", 2990, "Cotton poplin", "Relaxed"],
  ["zara", "women", "dresses", "Fitted Knit Midi Dress", "slim", "Black", 3990, "Rib knit"],
  ["zara", "women", "trousers", "Wide-Leg Trousers", "relaxed", "Beige", 3290, "Crepe"],
  ["zara", "women", "skirts", "Satin Slip Skirt", "regular", "Olive", 2590, "Satin"],
  ["zara", "women", "jackets", "Tailored Blazer", "regular", "Black", 5990, "Wool blend", "Structured"],
  ["nike", "women", "tshirts", "Sportswear Essential Tee", "regular", "Pink", 1995, "Cotton jersey"],
  ["nike", "women", "leggings", "One High-Rise Leggings", "slim", "Black", 3495, "Dri-FIT stretch"],
  ["nike", "women", "hoodies", "Phoenix Fleece Hoodie", "oversized", "Grey", 5495, "Brushed fleece", "Dropped"],
  ["nike", "women", "jackets", "Windrunner Jacket", "regular", "Black", 6995, "Woven nylon"],
  ["adidas", "women", "tshirts", "Boyfriend Tee", "relaxed", "White", 1999, "Cotton jersey", "Relaxed"],
  ["adidas", "women", "leggings", "Optime Training Tights", "slim", "Navy", 3299, "Recycled stretch"],
  ["adidas", "women", "hoodies", "Essentials Hoodie", "regular", "Grey", 3999, "Fleece"],
  ["levis", "women", "jeans", "High-Rise Skinny Jeans", "slim", "Indigo", 4999, "Stretch denim"],
  ["levis", "women", "jeans", "Straight Ankle Jeans", "regular", "Blue", 5999, "Cotton denim"],
  ["levis", "women", "shirts", "Essential Western Shirt", "regular", "Blue", 4299, "Light denim", "Regular"],
  ["levis", "women", "jackets", "Trucker Jacket", "regular", "Indigo", 6999, "Denim", "Structured"],
  ["uniqlo", "women", "tshirts", "Supima Crew Neck Tee", "regular", "White", 1290, "Supima cotton"],
  ["uniqlo", "women", "trousers", "Smart Ankle Trousers", "regular", "Navy", 2990, "Stretch blend"],
  ["uniqlo", "women", "dresses", "Cotton Shirt Dress", "relaxed", "Beige", 2990, "Cotton"],
  ["uniqlo", "women", "hoodies", "Sweat Zip Hoodie", "regular", "Grey", 2990, "Sweat cotton"],
  ["puma", "women", "tshirts", "Essentials Logo Tee", "regular", "Black", 1499, "Cotton jersey"],
  ["puma", "women", "leggings", "Studio Foundation Leggings", "slim", "Black", 1999, "Stretch poly"],
  ["puma", "women", "hoodies", "Cropped Hoodie", "relaxed", "Pink", 3499, "Fleece", "Relaxed"],
  ["bewakoof", "women", "tshirts", "Graphic Boyfriend Tee", "oversized", "Black", 599, "Cotton jersey", "Dropped"],
  ["bewakoof", "women", "jeans", "Mom Fit Jeans", "relaxed", "Blue", 1799, "Washed denim"],
  ["bewakoof", "women", "tops", "Ribbed Crop Top", "slim", "White", 599, "Cotton rib"],
  ["biba", "women", "dresses", "Anarkali Kurta Dress", "regular", "Red", 2999, "Cotton silk", undefined, true],
  ["biba", "women", "dresses", "A-Line Printed Dress", "regular", "Green", 2499, "Rayon", undefined, true],
  ["biba", "women", "tops", "Cotton Kurti Top", "regular", "Pink", 1499, "Cotton"],
  ["biba", "women", "skirts", "Flared Skirt", "regular", "Navy", 1799, "Crepe"],
  ["biba", "women", "trousers", "Palazzo Pants", "relaxed", "Beige", 1399, "Rayon"],
  // ---------- MEN (jackets, shorts; core men's range comes from the original catalog) ----------
  ["hm", "men", "jackets", "Regular Fit Bomber Jacket", "regular", "Olive", 3299, "Polyester twill", "Regular"],
  ["hm", "men", "shorts", "Regular Chino Shorts", "regular", "Beige", 1499, "Cotton twill"],
  ["zara", "men", "jackets", "Overshirt Jacket", "regular", "Olive", 4990, "Cotton blend", "Regular"],
  ["zara", "men", "shorts", "Tailored Bermuda Shorts", "regular", "Beige", 2790, "Linen blend"],
  ["nike", "men", "jackets", "Sportswear Windbreaker", "regular", "Black", 5995, "Woven nylon"],
  ["nike", "men", "shorts", "Dri-FIT Training Shorts", "regular", "Navy", 2495, "Dri-FIT poly"],
  ["adidas", "men", "jackets", "Track Top Jacket", "regular", "Black", 4999, "Recycled poly"],
  ["adidas", "men", "shorts", "Essentials 3-Stripes Shorts", "regular", "Grey", 2299, "French terry"],
  ["levis", "men", "jackets", "Type III Trucker Jacket", "regular", "Indigo", 7999, "Denim", "Structured"],
  ["levis", "men", "shorts", "502 Denim Shorts", "regular", "Blue", 3999, "Cotton denim"],
  ["uniqlo", "men", "jackets", "Ultra Light Down Jacket", "slim", "Navy", 6990, "Nylon, down fill"],
  ["uniqlo", "men", "shorts", "Easy Shorts", "regular", "Grey", 1990, "Cotton blend"],
  ["puma", "men", "jackets", "Essentials Padded Jacket", "relaxed", "Black", 5499, "Padded poly", "Relaxed"],
  ["puma", "men", "shorts", "Active Shorts", "regular", "Black", 1499, "Stretch poly"],
  ["snitch", "men", "jackets", "Faux Leather Jacket", "slim", "Black", 3499, "PU leather", "Structured", true],
  ["snitch", "men", "shorts", "Relaxed Cargo Shorts", "relaxed", "Olive", 1299, "Cotton twill"],
  ["rare-rabbit", "men", "jackets", "Quilted Bomber", "regular", "Navy", 7999, "Quilted poly"],
  ["bewakoof", "men", "shorts", "Cotton Jogger Shorts", "relaxed", "Grey", 599, "Cotton fleece"],
  // ---------- KIDS ----------
  ["hm", "kids", "baby-clothes", "Baby Cotton Bodysuit Set", "regular", "White", 999, "Organic cotton"],
  ["hm", "kids", "rompers", "Baby Romper Set", "relaxed", "Beige", 1299, "Cotton jersey"],
  ["hm", "kids", "tshirts", "Kids Printed Tee", "regular", "Blue", 599, "Cotton jersey"],
  ["hm", "kids", "shirts", "Kids Oxford Shirt", "regular", "Blue", 899, "Cotton oxford"],
  ["hm", "kids", "jeans", "Kids Straight Jeans", "regular", "Indigo", 1299, "Cotton denim"],
  ["hm", "kids", "hoodies", "Kids Pullover Hoodie", "regular", "Grey", 1299, "Cotton fleece"],
  ["hm", "kids", "dresses", "Kids Jersey Dress", "regular", "Pink", 1099, "Cotton jersey"],
  ["zara", "kids", "tshirts", "Kids Basic Tee", "regular", "White", 790, "Cotton jersey"],
  ["zara", "kids", "jackets", "Kids Puffer Jacket", "regular", "Navy", 3990, "Padded nylon"],
  ["zara", "kids", "dresses", "Kids Poplin Dress", "regular", "White", 2290, "Cotton poplin"],
  ["zara", "kids", "trousers", "Kids Chinos", "regular", "Beige", 1590, "Cotton twill"],
  ["nike", "kids", "tshirts", "Kids Sportswear Tee", "regular", "Black", 1295, "Cotton jersey"],
  ["nike", "kids", "hoodies", "Kids Club Fleece Hoodie", "regular", "Grey", 2795, "Fleece"],
  ["nike", "kids", "trousers", "Kids Training Trousers", "regular", "Black", 1995, "Dri-FIT poly"],
  ["adidas", "kids", "tshirts", "Kids Essentials Tee", "regular", "White", 1199, "Cotton jersey"],
  ["adidas", "kids", "jackets", "Kids Track Jacket", "regular", "Navy", 2999, "Recycled poly"],
  ["adidas", "kids", "hoodies", "Kids Trefoil Hoodie", "regular", "Black", 2799, "Cotton fleece"],
  ["puma", "kids", "tshirts", "Kids Logo Tee", "regular", "Red", 999, "Cotton jersey"],
  ["puma", "kids", "trousers", "Kids Sweatpants", "regular", "Grey", 1799, "French terry"],
  ["uniqlo", "kids", "tshirts", "Kids Airism Tee", "regular", "Navy", 790, "Airism poly"],
  ["uniqlo", "kids", "jackets", "Kids Ultra Light Down", "regular", "Black", 3990, "Nylon, down fill"],
  ["levis", "kids", "jeans", "Kids Skinny Jeans", "slim", "Indigo", 2499, "Stretch denim"],
  ["levis", "kids", "jackets", "Kids Trucker Jacket", "regular", "Indigo", 3499, "Denim"],
  ["firstcry", "kids", "baby-clothes", "Newborn Sleep Suit", "relaxed", "White", 499, "Soft cotton"],
  ["firstcry", "kids", "rompers", "Baby Cotton Romper", "regular", "Pink", 599, "Cotton jersey"],
  ["firstcry", "kids", "rompers", "Baby Hooded Romper", "relaxed", "Beige", 799, "Cotton fleece", undefined, true],
  ["firstcry", "kids", "school-uniforms", "School Shirt White", "regular", "White", 499, "Poly-cotton"],
  ["firstcry", "kids", "school-uniforms", "School Shirt Blue", "regular", "Blue", 549, "Poly-cotton"],
  ["biba", "kids", "dresses", "Girls Cotton Frock", "regular", "Red", 1499, "Cotton"],
  ["biba", "kids", "dresses", "Girls Festive Anarkali", "regular", "Pink", 1999, "Cotton silk", undefined, true],
  // ---------- UNISEX ----------
  ["nike", "unisex", "hoodies", "Club Fleece Pullover Hoodie", "relaxed", "Grey", 3995, "Brushed fleece", "Relaxed"],
  ["nike", "unisex", "tshirts", "Max90 Tee", "oversized", "Black", 2495, "Heavy cotton", "Dropped"],
  ["nike", "unisex", "jackets", "Windrunner Jacket", "regular", "Navy", 6495, "Woven nylon"],
  ["nike", "unisex", "joggers", "Club Fleece Joggers", "regular", "Black", 3495, "Fleece"],
  ["nike", "unisex", "sweatshirts", "Crew Sweatshirt", "relaxed", "Grey", 3295, "Fleece", "Relaxed"],
  ["adidas", "unisex", "hoodies", "Adicolor Hoodie", "regular", "Black", 4499, "Cotton fleece"],
  ["adidas", "unisex", "joggers", "Essentials Joggers", "regular", "Grey", 2999, "French terry"],
  ["adidas", "unisex", "sweatshirts", "Essentials Crew Sweatshirt", "regular", "Navy", 2999, "French terry"],
  ["hm", "unisex", "tshirts", "Oversized Cotton Tee", "oversized", "Beige", 799, "Cotton jersey", "Dropped"],
  ["hm", "unisex", "hoodies", "Loose Fit Hoodie", "oversized", "Black", 1999, "Sweatshirt fabric", "Dropped"],
  ["hm", "unisex", "sweatshirts", "Relaxed Sweatshirt", "relaxed", "Grey", 1499, "Cotton sweat"],
  ["hm", "unisex", "joggers", "Cotton Joggers", "regular", "Navy", 1499, "Cotton sweat"],
  ["uniqlo", "unisex", "sweatshirts", "U Crew Sweatshirt", "regular", "Beige", 1990, "Sweat cotton"],
  ["uniqlo", "unisex", "tshirts", "U Crew Neck Tee", "regular", "White", 1290, "Heavy cotton"],
  ["puma", "unisex", "hoodies", "Essentials Big Logo Hoodie", "regular", "Black", 3799, "Cotton fleece"],
  ["puma", "unisex", "joggers", "Essentials Slim Joggers", "slim", "Black", 2999, "French terry"],
  ["snitch", "unisex", "hoodies", "Boxy Unisex Hoodie", "oversized", "Beige", 1799, "Heavy fleece", "Dropped"],
  ["snitch", "unisex", "tshirts", "Boxy Tee", "oversized", "White", 899, "Cotton jersey", "Dropped"],
  ["bewakoof", "unisex", "tshirts", "Unisex Oversized Tee", "oversized", "Black", 699, "Cotton jersey", "Dropped"],
  ["bewakoof", "unisex", "hoodies", "Unisex Heavy Hoodie", "oversized", "Grey", 1499, "Heavy fleece", "Dropped"],
  ["bewakoof", "unisex", "joggers", "Unisex Cotton Joggers", "relaxed", "Grey", 1099, "Cotton fleece"],
  ["levis", "unisex", "jackets", "Trucker Jacket", "regular", "Indigo", 6999, "Denim", "Structured"],
  ["levis", "unisex", "tshirts", "Housemark Tee", "regular", "White", 1499, "Cotton jersey"],
  // ---------- MORE BRANDS (sample) ----------
  ["jack-jones", "men", "tshirts", "Slim Logo Tee", "slim", "Black", 1299, "Cotton jersey"],
  ["jack-jones", "men", "shirts", "Slim Oxford Shirt", "slim", "Blue", 2499, "Cotton oxford"],
  ["jack-jones", "men", "jeans", "Glenn Slim Jeans", "slim", "Indigo", 3999, "Stretch denim"],
  ["jack-jones", "men", "jackets", "Bomber Jacket", "regular", "Olive", 4999, "Polyester twill"],
  ["us-polo", "men", "tshirts", "Polo Pique Tee", "regular", "Navy", 1599, "Cotton pique"],
  ["us-polo", "men", "shirts", "Regular Casual Shirt", "regular", "White", 1999, "Cotton poplin"],
  ["us-polo", "men", "shorts", "Chino Shorts", "regular", "Beige", 1799, "Cotton twill"],
  ["us-polo", "women", "tshirts", "Women Polo Tee", "regular", "Pink", 1499, "Cotton pique"],
  ["us-polo", "kids", "tshirts", "Kids Polo Tee", "regular", "Blue", 899, "Cotton pique"],
  ["allen-solly", "men", "shirts", "Formal Slim Shirt", "slim", "White", 1799, "Cotton blend"],
  ["allen-solly", "men", "trousers", "Slim Formal Trousers", "slim", "Grey", 2299, "Stretch blend"],
  ["allen-solly", "men", "tshirts", "Henley Tee", "regular", "Beige", 1199, "Cotton jersey"],
  ["allen-solly", "women", "tops", "Work Top", "regular", "White", 1599, "Crepe"],
  ["allen-solly", "women", "trousers", "Formal Trousers", "regular", "Black", 2199, "Stretch blend"],
  ["allen-solly", "women", "shirts", "Women Formal Shirt", "regular", "Blue", 1899, "Cotton poplin"],
  ["van-heusen", "men", "shirts", "Regular Formal Shirt", "regular", "Blue", 1999, "Cotton poplin"],
  ["van-heusen", "men", "trousers", "Flat Front Trousers", "regular", "Navy", 2499, "Poly-viscose"],
  ["van-heusen", "men", "jackets", "Single Breasted Blazer", "regular", "Black", 5999, "Poly-wool", "Structured"],
  ["van-heusen", "women", "dresses", "Sheath Dress", "regular", "Navy", 2999, "Crepe"],
  ["van-heusen", "women", "shirts", "Women Poplin Shirt", "regular", "White", 1999, "Cotton poplin"],
  ["peter-england", "men", "shirts", "Solid Formal Shirt", "regular", "Blue", 1299, "Cotton blend"],
  ["peter-england", "men", "trousers", "Straight Trousers", "regular", "Grey", 1599, "Poly-viscose"],
  ["peter-england", "men", "tshirts", "Crew Tee", "regular", "Black", 799, "Cotton jersey"],
  ["roadster", "men", "tshirts", "Graphic Tee", "relaxed", "Black", 599, "Cotton jersey"],
  ["roadster", "men", "jeans", "Regular Fit Jeans", "regular", "Blue", 1499, "Cotton denim"],
  ["roadster", "men", "hoodies", "Fleece Hoodie", "relaxed", "Grey", 1299, "Cotton fleece"],
  ["roadster", "women", "tshirts", "Boxy Tee", "oversized", "White", 599, "Cotton jersey", "Dropped"],
  ["roadster", "women", "jeans", "Wide-Leg Jeans", "relaxed", "Blue", 1799, "Washed denim"],
  ["tommy", "men", "tshirts", "Flag Logo Tee", "regular", "Navy", 2999, "Cotton jersey"],
  ["tommy", "men", "shirts", "Oxford Shirt", "regular", "White", 4999, "Cotton oxford"],
  ["tommy", "men", "jeans", "Straight Jeans", "regular", "Indigo", 6999, "Cotton denim"],
  ["tommy", "women", "dresses", "Knit Dress", "regular", "Red", 6999, "Cotton knit"],
  ["tommy", "women", "tops", "Rib Top", "slim", "White", 2999, "Cotton rib"],
  ["tommy", "kids", "tshirts", "Kids Logo Tee", "regular", "Red", 1999, "Cotton jersey"],
  ["tommy", "kids", "hoodies", "Kids Hoodie", "regular", "Navy", 3999, "Cotton fleece"],
  ["mango", "women", "dresses", "Linen Midi Dress", "relaxed", "Beige", 4999, "Linen blend"],
  ["mango", "women", "trousers", "Pleated Trousers", "regular", "Black", 3999, "Crepe"],
  ["mango", "women", "shirts", "Linen Shirt", "relaxed", "White", 3499, "Linen"],
  ["mango", "women", "jackets", "Structured Blazer", "regular", "Beige", 5999, "Poly blend", "Structured"],
  ["mango", "women", "skirts", "Midi Skirt", "regular", "Olive", 2999, "Satin"],
  ["gap", "men", "tshirts", "Logo Tee", "regular", "Grey", 1499, "Cotton jersey"],
  ["gap", "men", "hoodies", "Logo Hoodie", "regular", "Navy", 3299, "Cotton fleece"],
  ["gap", "men", "jeans", "Straight Jeans", "regular", "Blue", 3999, "Cotton denim"],
  ["gap", "women", "tshirts", "Vintage Tee", "relaxed", "White", 1499, "Cotton jersey"],
  ["gap", "women", "leggings", "High Rise Leggings", "slim", "Black", 2499, "Stretch cotton"],
  ["gap", "kids", "tshirts", "Kids Logo Tee", "regular", "Pink", 999, "Cotton jersey"],
  ["gap", "kids", "hoodies", "Kids Logo Hoodie", "regular", "Grey", 1999, "Cotton fleece"],
  ["gap", "unisex", "hoodies", "Unisex Logo Hoodie", "regular", "Black", 3499, "Cotton fleece"],
  ["gap", "unisex", "sweatshirts", "Crew Sweatshirt", "regular", "Beige", 2999, "French terry"],
  ["fabindia", "women", "tops", "Cotton Kurta Top", "regular", "Beige", 1999, "Cotton"],
  ["fabindia", "women", "dresses", "Block Print Dress", "regular", "Blue", 3499, "Cotton"],
  ["fabindia", "women", "trousers", "Cotton Palazzo", "relaxed", "Beige", 1799, "Cotton"],
  ["fabindia", "men", "shirts", "Cotton Kurta Shirt", "relaxed", "White", 1999, "Cotton"],
  ["fabindia", "men", "trousers", "Cotton Pants", "regular", "Beige", 2499, "Cotton"],
  ["wrogn", "men", "tshirts", "Slim Graphic Tee", "slim", "Black", 799, "Cotton jersey"],
  ["wrogn", "men", "jeans", "Skinny Jeans", "slim", "Indigo", 1999, "Stretch denim"],
  ["wrogn", "men", "shirts", "Checked Shirt", "slim", "Red", 1499, "Cotton"],
  ["wrogn", "unisex", "tshirts", "Boxy Tee", "oversized", "Grey", 899, "Cotton jersey", "Dropped"],
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function lengthFitFor(category: CategoryId, fit: FitPref, name: string): LengthFit {
  if (/crop/i.test(name)) return "Cropped";
  if (fit === "oversized" && CATEGORY_DEFS[category].group === "top") return "Longline";
  return "Regular";
}

function buildProduct(tuple: Tuple): UProduct {
  const [brandId, segment, category, name, fit, colorName, price, material, shoulderFit, pending] = tuple;
  const [cName, cFamily, cHex] = color(colorName);
  const chart = buildChart(brandId, segment, category, fit);
  const status: VerificationStatus = pending ? "pending" : "demo";
  const brandName = UBRAND_MAP[brandId]?.name ?? brandId;
  return {
    id: `${brandId}-${segment}-${slugify(name)}`,
    slug: `${brandId}-${segment}-${slugify(name)}`,
    brandId,
    name,
    segment,
    category,
    fitType: fit,
    colorName: cName,
    colorFamily: cFamily,
    colorHex: cHex,
    price,
    currency: "INR",
    material,
    availableSizes: Object.keys(chart),
    sizeChart: chart,
    shoulderFit: shoulderFit ?? null,
    lengthFit: lengthFitFor(category, fit, name),
    description: `${brandName} ${name.toLowerCase()} in ${cName.toLowerCase()}. ${fit[0].toUpperCase()}${fit.slice(1)} fit, ${material.toLowerCase()}. Sample garment measurements for demonstration.`,
    measurementSource: pending ? PENDING_SOURCE : SAMPLE_SOURCE,
    verificationStatus: status,
    lastVerifiedAt: null,
    lastCheckedAt: DATA_CHECKED_ON,
  };
}

const LEGACY_CATEGORY: Record<string, CategoryId> = {
  "T-Shirts": "tshirts",
  Shirts: "shirts",
  Jeans: "jeans",
  Trousers: "trousers",
  Hoodies: "hoodies",
};

/** The original 50-product men's catalog is kept and mapped into the universal model. */
function adaptLegacy(): UProduct[] {
  return LEGACY_PRODUCTS.map((p) => {
    const category = LEGACY_CATEGORY[p.category] ?? "tshirts";
    return {
      id: p.id,
      slug: p.slug,
      brandId: p.brandId,
      name: p.name,
      segment: "men" as const,
      category,
      fitType: p.fitType,
      colorName: p.colorName,
      colorFamily: (p.colorFamily as ColorFamily) ?? "Black",
      colorHex: p.colorHex,
      price: p.price,
      currency: "INR" as const,
      material: p.material,
      availableSizes: [...p.availableSizes],
      sizeChart: Object.fromEntries(Object.entries(p.sizeChart).map(([size, spec]) => [size, { ...spec }])),
      shoulderFit: p.shoulderFit,
      lengthFit: p.lengthFit,
      description: p.description,
      measurementSource: p.measurementSource,
      verificationStatus: p.verificationStatus,
      lastVerifiedAt: p.verificationStatus === "verified" ? p.lastCheckedAt : null,
      lastCheckedAt: p.lastCheckedAt,
    };
  });
}

function dedupe(products: UProduct[]): UProduct[] {
  const seen = new Set<string>();
  const out: UProduct[] = [];
  for (const p of products) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
  }
  return out;
}

export const PRODUCTS: UProduct[] = dedupe([...VERIFIED_PRODUCTS, ...adaptLegacy(), ...TEMPLATES.map(buildProduct)]);

export const PRODUCT_MAP: Record<string, UProduct> = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

export function getProduct(idOrSlug: string): UProduct | undefined {
  return PRODUCT_MAP[idOrSlug] ?? PRODUCTS.find((p) => p.slug === idOrSlug);
}

/* ---------- Footwear ---------- */

type ShoeTuple = [
  brand: string,
  segment: Segment,
  type: ShoeType,
  name: string,
  color: string,
  price: number,
  lastWidth: "narrow" | "regular" | "wide",
  half?: true,
  pending?: true,
];

const SHOE_TEMPLATES: ShoeTuple[] = [
  ["nike", "men", "sneakers", "Air Max Everyday", "Black", 8995, "regular", true],
  ["nike", "women", "sneakers", "Court Vision Low", "White", 6995, "narrow", true],
  ["nike", "unisex", "sneakers", "Dunk Low Retro", "Grey", 9795, "regular", true],
  ["nike", "kids", "kids", "Star Runner Kids", "Navy", 3495, "regular"],
  ["adidas", "men", "sneakers", "Ultraboost Light", "Black", 15999, "regular", true],
  ["adidas", "unisex", "sneakers", "Samba OG", "White", 9999, "narrow", true],
  ["adidas", "women", "sneakers", "Grand Court", "White", 5999, "regular", true],
  ["adidas", "men", "sandals", "Adilette Slides", "Black", 1999, "wide"],
  ["adidas", "kids", "kids", "Tensaur Run Kids", "Blue", 3299, "regular"],
  ["puma", "men", "sneakers", "Smash V2", "White", 3999, "regular", true],
  ["puma", "women", "sneakers", "Carina Street", "White", 4499, "narrow", true],
  ["puma", "kids", "kids", "Anzarun Kids", "Grey", 2799, "regular"],
  ["bata", "men", "formal", "Derby Leather Formal", "Black", 2999, "regular"],
  ["bata", "men", "formal", "Oxford Classic", "Brown", 3499, "narrow", undefined, true],
  ["bata", "men", "boots", "Chelsea Boots", "Black", 4499, "regular"],
  ["bata", "men", "sandals", "Comfort Sandals", "Brown", 1299, "wide"],
  ["bata", "women", "sandals", "Block Heel Sandals", "Beige", 1999, "narrow"],
  ["bata", "women", "formal", "Ballet Flats", "Black", 1299, "regular"],
  ["bata", "women", "boots", "Ankle Boots", "Black", 3999, "regular", true],
  ["bata", "kids", "kids", "School Shoes Black", "Black", 1299, "wide"],
  ["campus", "men", "sneakers", "Oxyfit Running", "Blue", 1799, "regular"],
  ["campus", "women", "sneakers", "Sprint Women Running", "Pink", 1499, "narrow"],
  ["campus", "men", "sandals", "Floater Sandals", "Black", 899, "wide"],
  ["campus", "unisex", "sneakers", "Ocean Pro", "Grey", 1699, "regular", undefined, true],
  ["campus", "kids", "kids", "Mini Runner", "Red", 999, "regular"],
  ["firstcry", "kids", "kids", "Toddler First Walkers", "Pink", 799, "regular"],
  ["firstcry", "kids", "kids", "Kids Velcro Sneakers", "Blue", 899, "wide"],
];

const TYPE_BASE_ALLOWANCE: Record<ShoeType, number> = { sneakers: 12, formal: 10, sandals: 8, boots: 14, kids: 15 };
const WIDTH_DELTA = { narrow: -3, regular: 3, wide: 9 } as const;

function ukRange(segment: Segment, toddler: boolean): number[] {
  if (segment === "kids") {
    const out: number[] = [];
    const from = toddler ? 4 : 9;
    const to = toddler ? 10 : 19;
    for (let k = from; k <= to; k += 1) out.push(k);
    return out;
  }
  const [from, to] = segment === "women" ? [3, 9] : segment === "unisex" ? [3, 12] : [5, 12];
  const out: number[] = [];
  for (let u = from; u <= to; u += 1) out.push(u);
  return out;
}

function buildShoeSizes(segment: Segment, type: ShoeType, brandId: string, width: "narrow" | "regular" | "wide", half: boolean, toddler: boolean): ShoeSize[] {
  const kind = lastKindFor(segment);
  const brandMm = BRAND_OFFSETS[brandId]?.shoeMm ?? 0;
  const base = ukRange(segment, toddler);
  const ukValues = half && segment !== "kids" ? base.flatMap((u, i) => (i < base.length - 1 ? [u, u + 0.5] : [u])) : base;
  return ukValues.map((uk) => {
    const inside = round1(footMmForUk(uk, kind) + TYPE_BASE_ALLOWANCE[type] + brandMm);
    const baseWidth = kind === "kids" ? 55 + (uk - 4) * 2.7 : kind === "women" ? 88 + (uk - 3) * 1.5 : 92 + (uk - 3) * 1.4;
    return { uk, insideLengthMm: inside, insideWidthMm: round1(baseWidth + WIDTH_DELTA[width]) };
  });
}

function buildShoe(tuple: ShoeTuple): UShoe {
  const [brandId, segment, type, name, colorName, price, width, half, pending] = tuple;
  const [cName, , cHex] = color(colorName);
  const toddler = /toddler|walker/i.test(name);
  const id = `${brandId}-${segment}-shoe-${slugify(name)}`;
  return {
    id,
    slug: id,
    brandId,
    name,
    segment,
    shoeType: type,
    colorName: cName,
    colorHex: cHex,
    price,
    currency: "INR",
    sizes: buildShoeSizes(segment, type, brandId, width, half === true, toddler),
    description: `${name} in ${cName.toLowerCase()}. ${width === "wide" ? "Wider last." : width === "narrow" ? "Narrower last." : "Regular-width last."} Sample shoe measurements for demonstration.`,
    measurementSource: pending ? PENDING_SOURCE : SAMPLE_SOURCE,
    verificationStatus: pending ? "pending" : "demo",
    lastVerifiedAt: null,
    lastCheckedAt: DATA_CHECKED_ON,
  };
}

export const SHOES: UShoe[] = [...VERIFIED_SHOES, ...SHOE_TEMPLATES.map(buildShoe)];
export const SHOE_MAP: Record<string, UShoe> = Object.fromEntries(SHOES.map((s) => [s.id, s]));

export function getShoe(idOrSlug: string): UShoe | undefined {
  return SHOE_MAP[idOrSlug] ?? SHOES.find((s) => s.slug === idOrSlug);
}

/* ---------- Queries ---------- */

export function productsFor(options: { segment?: Segment; category?: CategoryId; brandId?: string } = {}): UProduct[] {
  return PRODUCTS.filter(
    (p) =>
      (!options.segment || p.segment === options.segment) &&
      (!options.category || p.category === options.category) &&
      (!options.brandId || p.brandId === options.brandId),
  );
}

export function shoesFor(options: { segment?: Segment; brandId?: string; type?: ShoeType } = {}): UShoe[] {
  return SHOES.filter(
    (s) => (!options.segment || s.segment === options.segment) && (!options.brandId || s.brandId === options.brandId) && (!options.type || s.shoeType === options.type),
  );
}

export interface BrandStats {
  clothing: number;
  shoes: number;
  verified: number;
  demo: number;
  pending: number;
  segments: Segment[];
}

export function brandStats(brandId: string): BrandStats {
  const items = [...PRODUCTS.filter((p) => p.brandId === brandId), ...SHOES.filter((s) => s.brandId === brandId)];
  const segments = Array.from(new Set(items.map((i) => i.segment)));
  return {
    clothing: PRODUCTS.filter((p) => p.brandId === brandId).length,
    shoes: SHOES.filter((s) => s.brandId === brandId).length,
    verified: items.filter((i) => i.verificationStatus === "verified").length,
    demo: items.filter((i) => i.verificationStatus === "demo").length,
    pending: items.filter((i) => i.verificationStatus === "pending").length,
    segments,
  };
}
