import { SEGMENTS, SEGMENT_LABELS, CATEGORY_DEFS, SHOE_TYPES, SHOE_TYPE_LABELS, type CategoryId, type FeedbackEntry, type FitPref, type LengthFit, type Member, type Segment, type ShoeType, type ShoulderFit, type UProduct, type UShoe } from "./types";
import { rankProducts, type RankedProduct, type UnivResult } from "./engine";
import { rankShoes } from "./footwear";
import { UBRANDS } from "../../data/universal/brands";

/**
 * REVERSE FIT FINDER
 * ------------------
 * A deterministic, rule-based parser turns a sentence such as
 *   "Find black oversized T-shirts with relaxed shoulders and regular length"
 * into structured filters. No external model is involved.
 */

export interface Filters {
  segment?: Segment;
  category?: CategoryId;
  brandIds: string[];
  colors: string[]; // lower-case colour words
  fit?: FitPref;
  shoulderFit?: ShoulderFit;
  lengthFit?: LengthFit;
  materials: string[];
  maxPrice?: number;
  minPrice?: number;
  size?: string;
  inMySize: boolean;
  wantsShoes: boolean;
  shoeType?: ShoeType;
}

export const EMPTY_FILTERS: Filters = { brandIds: [], colors: [], materials: [], inMySize: false, wantsShoes: false };

export interface ParsedQuery {
  filters: Filters;
  understood: string[];
  ignored: string[];
}

const SEGMENT_WORDS: Array<[RegExp, Segment]> = [
  [/\b(unisex|gender[- ]neutral)\b/, "unisex"],
  [/\b(women'?s?|womens|woman|ladies|lady|female|girls?'?s?)\b/, "women"],
  [/\b(kids?'?s?|child(ren)?|boys?'?s?|baby|babies|toddlers?|infants?)\b/, "kids"],
  [/\b(men'?s?|mens|man|male|guys?)\b/, "men"],
];

const CATEGORY_WORDS: Array<[RegExp, CategoryId]> = [
  [/\bschool[- ]?(uniforms?|shirts?)\b/, "school-uniforms"],
  [/\b(rompers?|onesies?|sleep ?suits?)\b/, "rompers"],
  [/\b(bodysuits?|baby clothes)\b/, "baby-clothes"],
  [/\bt[- ]?shirts?\b|\btees?\b/, "tshirts"],
  [/\bsweatshirts?\b/, "sweatshirts"],
  [/\b(hoodies?|hoodys?)\b/, "hoodies"],
  [/\b(jackets?|blazers?|bombers?|coats?|windbreakers?|puffers?)\b/, "jackets"],
  [/\bjeans?\b|\bdenims?\b/, "jeans"],
  [/\b(joggers?|sweatpants|track ?pants)\b/, "joggers"],
  [/\b(leggings?|tights)\b/, "leggings"],
  [/\b(trousers?|pants|chinos?|palazzos?)\b/, "trousers"],
  [/\bshorts\b|\bbermudas?\b/, "shorts"],
  [/\bskirts?\b/, "skirts"],
  [/\b(dress(es)?|frocks?|anarkalis?|gowns?)\b/, "dresses"],
  [/\bshirts?\b/, "shirts"],
  [/\btops?\b|\bkurtis?\b/, "tops"],
];

const SHOE_WORDS: Array<[RegExp, ShoeType | "any"]> = [
  [/\b(sneakers?|trainers?|running shoes?)\b/, "sneakers"],
  [/\b(formal shoes?|oxfords?|derby|loafers?|flats)\b/, "formal"],
  [/\b(sandals?|slides?|floaters?|flip[- ]?flops?)\b/, "sandals"],
  [/\bboots?\b/, "boots"],
  [/\b(kids? (shoes?|footwear)|school shoes?)\b/, "kids"],
  [/\b(shoes?|footwear)\b/, "any"],
];

const COLOR_WORDS: Record<string, string[]> = {
  black: ["black"],
  white: ["white"],
  blue: ["blue", "indigo"],
  navy: ["navy"],
  indigo: ["indigo"],
  beige: ["beige", "sand", "cream"],
  sand: ["sand", "beige"],
  grey: ["grey", "gray"],
  gray: ["grey"],
  green: ["green", "olive"],
  olive: ["olive"],
  red: ["red"],
  pink: ["pink"],
  brown: ["brown"],
};

const FIT_WORDS: Array<[RegExp, FitPref]> = [
  [/\b(oversized|oversize|baggy|boxy)\b/, "oversized"],
  [/\b(relaxed|loose|comfortable)\b(?! shoulders?)/, "relaxed"],
  [/\b(slim|skinny|fitted|tailored)\b/, "slim"],
  [/\bregular( fit)?\b(?! length| shoulders?)/, "regular"],
];

const MATERIALS = ["cotton", "denim", "fleece", "linen", "satin", "leather", "nylon", "viscose", "wool", "rayon", "polyester", "poly", "twill", "jersey", "silk", "down"];

function parsePrice(text: string): { max?: number; min?: number } {
  const clean = text.replace(/,/g, "").replace(/₹|rs\.?|inr/g, "");
  const max = clean.match(/\b(?:under|below|less than|upto|up to|within|max(?:imum)?|cheaper than)\s*(\d{3,6})\b/);
  const min = clean.match(/\b(?:above|over|more than|at least|minimum|min)\s*(\d{3,6})\b/);
  const between = clean.match(/\bbetween\s*(\d{3,6})\s*(?:and|to|-)\s*(\d{3,6})\b/);
  if (between) return { min: Number(between[1]), max: Number(between[2]) };
  return { max: max ? Number(max[1]) : undefined, min: min ? Number(min[1]) : undefined };
}

function parseSize(text: string): string | undefined {
  const kids = text.match(/\bsize\s*(\d{1,2}-\d{1,2}\s?[ym])\b/i) ?? text.match(/\b(\d{1,2}-\d{1,2}\s?[ym])\b/i);
  if (kids) return kids[1].replace(/\s/g, "").toUpperCase();
  const alpha = text.match(/\b(?:in |available in |size )(xxl|xl|xs|s|m|l)\b(?!-)/i);
  if (alpha) return alpha[1].toUpperCase();
  const numeric = text.match(/\bsize\s*(\d{2})\b/i);
  if (numeric) return numeric[1];
  return undefined;
}

export function parseFitQuery(input: string): ParsedQuery {
  const text = input.toLowerCase().replace(/[’`]/g, "'").slice(0, 300);
  const filters: Filters = { brandIds: [], colors: [], materials: [], inMySize: false, wantsShoes: false };
  const understood: string[] = [];

  for (const [re, segment] of SEGMENT_WORDS) {
    if (re.test(text)) {
      filters.segment = segment;
      understood.push(SEGMENT_LABELS[segment]);
      break;
    }
  }

  let shoeMatched = false;
  for (const [re, type] of SHOE_WORDS) {
    if (re.test(text)) {
      filters.wantsShoes = true;
      shoeMatched = true;
      if (type !== "any") {
        filters.shoeType = type;
        understood.push(SHOE_TYPE_LABELS[type]);
      } else understood.push("Footwear");
      break;
    }
  }

  if (!shoeMatched) {
    for (const [re, category] of CATEGORY_WORDS) {
      if (re.test(text)) {
        filters.category = category;
        understood.push(CATEGORY_DEFS[category].label);
        break;
      }
    }
  }

  for (const brand of UBRANDS) {
    const names = new Set<string>([brand.name.toLowerCase(), brand.id.replace(/-/g, " ")]);
    if (brand.id === "levis") names.add("levis").add("levi");
    if (brand.id === "hm") names.add("h&m").add("h and m");
    const hit = [...names].some((n) => new RegExp(`(^|[^a-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}('s)?([^a-z0-9]|$)`).test(text));
    if (hit) {
      filters.brandIds.push(brand.id);
      understood.push(brand.name);
    }
  }

  for (const [word, matches] of Object.entries(COLOR_WORDS)) {
    if (new RegExp(`\\b${word}\\b`).test(text) && !filters.colors.includes(matches[0])) {
      filters.colors.push(...matches.filter((m) => !filters.colors.includes(m)));
      understood.push(word[0].toUpperCase() + word.slice(1));
    }
  }

  for (const [re, fit] of FIT_WORDS) {
    if (re.test(text)) {
      filters.fit = fit;
      understood.push(`${fit[0].toUpperCase()}${fit.slice(1)} fit`);
      break;
    }
  }

  if (/\b(dropped|drop) shoulders?\b/.test(text)) filters.shoulderFit = "Dropped";
  else if (/\brelaxed shoulders?\b/.test(text)) filters.shoulderFit = "Relaxed";
  else if (/\bstructured shoulders?\b/.test(text)) filters.shoulderFit = "Structured";
  else if (/\bregular shoulders?\b/.test(text)) filters.shoulderFit = "Regular";
  if (filters.shoulderFit) understood.push(`${filters.shoulderFit} shoulders`);

  if (/\bcropped( length)?\b/.test(text)) filters.lengthFit = "Cropped";
  else if (/\b(longline|long length|long)\b/.test(text) && /\b(length|longline)\b/.test(text)) filters.lengthFit = "Longline";
  else if (/\bregular length\b/.test(text)) filters.lengthFit = "Regular";
  if (filters.lengthFit) understood.push(`${filters.lengthFit} length`);

  for (const material of MATERIALS) {
    if (new RegExp(`\\b${material}\\b`).test(text)) {
      filters.materials.push(material === "poly" ? "poly" : material);
      understood.push(material[0].toUpperCase() + material.slice(1));
    }
  }

  const price = parsePrice(text);
  filters.maxPrice = price.max;
  filters.minPrice = price.min;
  if (price.max !== undefined) understood.push(`Under ₹${price.max.toLocaleString("en-IN")}`);
  if (price.min !== undefined) understood.push(`Over ₹${price.min.toLocaleString("en-IN")}`);

  filters.size = parseSize(input);
  if (filters.size) understood.push(`Size ${filters.size}`);

  if (/\b(my size|fits me|for me)\b/.test(text)) {
    filters.inMySize = true;
    understood.push("In my size");
  }

  const known = new Set(["find", "show", "me", "with", "and", "a", "an", "the", "in", "for", "of", "to", "that", "have", "has", "looking", "want", "need", "some", "any", "i", "my", "size", "fit", "length", "shoulder", "shoulders", "under", "below", "above", "over", "than", "less", "more", "available"]);
  const ignored = text
    .split(/[^a-z0-9₹&']+/)
    .filter((w) => w.length > 3 && !known.has(w))
    .filter((w) => !understood.join(" ").toLowerCase().includes(w))
    .filter((w) => !/^\d+$/.test(w))
    .slice(0, 6);

  return { filters, understood, ignored };
}

function colorMatches(name: string, family: string, colors: string[]): boolean {
  if (colors.length === 0) return true;
  const n = name.toLowerCase();
  const f = family.toLowerCase();
  return colors.some((c) => n.includes(c) || f === c);
}

export function applyFilters(products: UProduct[], filters: Filters): UProduct[] {
  return products.filter((p) => {
    if (filters.segment && p.segment !== filters.segment && p.segment !== "unisex") return false;
    if (filters.category && p.category !== filters.category) return false;
    if (filters.brandIds.length && !filters.brandIds.includes(p.brandId)) return false;
    if (!colorMatches(p.colorName, p.colorFamily, filters.colors)) return false;
    if (filters.fit && p.fitType !== filters.fit) return false;
    if (filters.shoulderFit && p.shoulderFit !== filters.shoulderFit) return false;
    if (filters.lengthFit && p.lengthFit !== filters.lengthFit) return false;
    if (filters.materials.length && !filters.materials.some((m) => p.material.toLowerCase().includes(m))) return false;
    if (filters.maxPrice !== undefined && p.price > filters.maxPrice) return false;
    if (filters.minPrice !== undefined && p.price < filters.minPrice) return false;
    if (filters.size && !p.availableSizes.map((s) => s.toUpperCase()).includes(filters.size.toUpperCase())) return false;
    return true;
  });
}

export function applyShoeFilters(shoes: UShoe[], filters: Filters): UShoe[] {
  return shoes.filter((s) => {
    if (filters.segment && s.segment !== filters.segment && s.segment !== "unisex") return false;
    if (filters.shoeType && s.shoeType !== filters.shoeType) return false;
    if (filters.brandIds.length && !filters.brandIds.includes(s.brandId)) return false;
    if (filters.colors.length && !filters.colors.some((c) => s.colorName.toLowerCase().includes(c))) return false;
    if (filters.maxPrice !== undefined && s.price > filters.maxPrice) return false;
    if (filters.minPrice !== undefined && s.price < filters.minPrice) return false;
    return true;
  });
}

export interface FinderRow {
  product: UProduct;
  result: UnivResult;
  reasons: string[];
}

function describeResult(r: UnivResult): string | null {
  if (!r.available) return null;
  const dims = r.dimensions.map((d) => `${d.label.toLowerCase()} ${d.compatibility.toLowerCase()}`).join(", ");
  return `Size ${r.recommendedSize} · ${r.fitScore}/100 compatibility (${dims})`;
}

/** Rank filtered products by compatibility with the member's passport. Search fit overrides the preferred fit for scoring. */
export function findProducts(member: Member | null, products: UProduct[], filters: Filters, memory: FeedbackEntry[] = []): FinderRow[] {
  const matched = applyFilters(products, filters);
  const matchedReasons = (p: UProduct): string[] => {
    const r: string[] = [];
    if (filters.colors.length) r.push(`${p.colorName}`);
    if (filters.fit) r.push(`${p.fitType} fit`);
    if (filters.shoulderFit && p.shoulderFit) r.push(`${p.shoulderFit.toLowerCase()} shoulders`);
    if (filters.lengthFit) r.push(`${p.lengthFit.toLowerCase()} length`);
    if (filters.materials.length) r.push(p.material.toLowerCase());
    if (filters.maxPrice !== undefined) r.push(`₹${p.price.toLocaleString("en-IN")} is within budget`);
    if (filters.size) r.push(`available in ${filters.size}`);
    return r;
  };

  if (!member) {
    return matched.map((product) => ({
      product,
      result: { available: false, productId: product.id, reason: "Create a Fit Passport to rank by compatibility.", needs: [], verification: { status: product.verificationStatus, label: product.verificationStatus, source: product.measurementSource, lastVerifiedAt: product.lastVerifiedAt, lastCheckedAt: product.lastCheckedAt } },
      reasons: matchedReasons(product),
    }));
  }

  const scoringMember: Member = filters.fit ? { ...member, fitPreference: filters.fit } : member;
  let ranked: RankedProduct[] = rankProducts(scoringMember, matched, memory);
  if (filters.inMySize) ranked = ranked.filter((r) => r.result.available && r.result.fitScore >= 70);
  return ranked.map(({ product, result }) => {
    const reasons = matchedReasons(product);
    const d = describeResult(result);
    if (d) reasons.push(d);
    if (result.available && result.memory.hint) reasons.push(result.memory.hint);
    return { product, result, reasons };
  });
}

export function findShoes(member: Member | null, shoes: UShoe[], filters: Filters) {
  const matched = applyShoeFilters(shoes, filters);
  if (!member) return matched.map((shoe) => ({ shoe, result: null as ReturnType<typeof rankShoes>[number]["result"] | null }));
  return rankShoes(member, matched).map(({ shoe, result }) => ({ shoe, result }));
}

export const EXAMPLE_QUERIES = [
  "Find black oversized T-shirts with relaxed shoulders and regular length",
  "Women's dresses under 3000 in my size",
  "Kids hoodies in grey",
  "Unisex joggers under 3000",
  "White sneakers under 8000",
];

export { SEGMENTS, SHOE_TYPES };
