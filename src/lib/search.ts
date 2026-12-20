import { PRODUCTS } from "@/data/products";
import { recommendSize } from "./engine";
import {
  CATEGORIES,
  TOP_CATEGORIES,
  type Category,
  type ColorFamily,
  type FitMemoryEntry,
  type FitPreference,
  type FitProfile,
  type LengthFit,
  type MaterialFamily,
  type Product,
  type ShoulderFit,
  type SizeRecommendationResult,
} from "./types";

export interface DiscoverFilters {
  brandId: string;
  category: Category | "all";
  colorFamily: ColorFamily | "all";
  fitType: FitPreference | "all";
  maxPrice: number;
  size: string | "all";
  materialFamily: MaterialFamily | "all";
  shoulderFit: ShoulderFit | "all";
  lengthFit: LengthFit | "all";
}

export const DEFAULT_FILTERS: DiscoverFilters = {
  brandId: "all",
  category: "all",
  colorFamily: "all",
  fitType: "all",
  maxPrice: 5000,
  size: "all",
  materialFamily: "all",
  shoulderFit: "all",
  lengthFit: "all",
};

export const PRICE_CEILING = 5000;

export const COLOR_OPTIONS: ColorFamily[] = ["Black", "White", "Blue", "Beige", "Grey"];
export const MATERIAL_OPTIONS: MaterialFamily[] = ["Cotton", "Denim", "Fleece", "Linen Blend", "Twill"];
export const SHOULDER_OPTIONS: ShoulderFit[] = ["Structured", "Regular", "Relaxed", "Dropped"];
export const LENGTH_OPTIONS: LengthFit[] = ["Cropped", "Regular", "Longline"];

export interface ParsedQuery {
  filters: DiscoverFilters;
  detected: string[];
  ignoredText: string;
}

function emptyFilters(): DiscoverFilters {
  return { ...DEFAULT_FILTERS };
}

/**
 * Transparent, rule-based query understanding. It extracts only values that
 * exist in the demo catalog and reports what it understood back to the user.
 */
export function parseFitQuery(query: string, base: DiscoverFilters = DEFAULT_FILTERS): ParsedQuery {
  const filters: DiscoverFilters = { ...base };
  const detected: string[] = [];
  let text = ` ${query.toLowerCase().replace(/[’']/g, "'")} `;

  const setOnce = (label: string, apply: () => void) => {
    apply();
    if (!detected.includes(label)) detected.push(label);
  };

  // Price
  const priceMatch = text.match(/(?:under|below|less than|max(?:imum)?|upto|up to|budget)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)\s*(k)?/);
  if (priceMatch) {
    const raw = Number(priceMatch[1].replace(/,/g, ""));
    if (Number.isFinite(raw) && raw > 0) {
      const amount = priceMatch[2] ? raw * 1000 : raw;
      const capped = Math.max(299, Math.min(PRICE_CEILING, Math.round(amount)));
      setOnce(`Budget ≤ ₹${capped.toLocaleString("en-IN")}`, () => {
        filters.maxPrice = capped;
      });
      text = text.replace(priceMatch[0], " ");
    }
  }

  // Shoulder detail (capture before generic fit words)
  if (/\b(?:relaxed|relaxed-fit)\s+shoulders?\b/.test(text)) {
    setOnce("Relaxed shoulder", () => {
      filters.shoulderFit = "Relaxed";
    });
  } else if (/\bstructured\s+shoulders?\b/.test(text)) {
    setOnce("Structured shoulder", () => {
      filters.shoulderFit = "Structured";
    });
  } else if (/\bregular\s+shoulders?\b/.test(text)) {
    setOnce("Regular shoulder", () => {
      filters.shoulderFit = "Regular";
    });
  } else if (/\bdrop(?:ped)?\s+shoulders?\b/.test(text)) {
    setOnce("Dropped shoulder", () => {
      filters.shoulderFit = "Dropped";
    });
  }
  text = text.replace(/\b(?:relaxed|dropped|drop|structured|regular)(?:-fit)?\s+shoulders?(?:\s+fit)?\b/g, " ");

  // Length detail (before generic fit words)
  if (/\b(regular|cropped|longline|long)\s+length\b/.test(text)) {
    const lengthToken = text.match(/\b(regular|cropped|longline|long)\s+length\b/)?.[1];
    if (lengthToken) {
      const mapped: LengthFit = lengthToken === "long" ? "Longline" : (lengthToken.charAt(0).toUpperCase() + lengthToken.slice(1)) as LengthFit;
      setOnce(`${mapped} length`, () => {
        filters.lengthFit = mapped;
      });
    }
  }
  text = text.replace(/\b(?:regular|cropped|longline|long)\s+length\b/g, " ");

  // Color
  const colorPatterns: Array<[RegExp, ColorFamily]> = [
    [/\b(?:black|jet black|washed black)\b/, "Black"],
    [/\b(?:white|off[- ]white|ivory)\b/, "White"],
    [/\b(?:blue|indigo|denim blue|sky blue|slate blue)\b/, "Blue"],
    [/\b(?:beige|sand|oat|stone|cream|natural|khaki)\b/, "Beige"],
    [/\b(?:grey|gray|heather)\b/, "Grey"],
  ];
  for (const [pattern, color] of colorPatterns) {
    if (pattern.test(text)) {
      setOnce(`Colour: ${color}`, () => {
        filters.colorFamily = color;
      });
      break;
    }
  }

  // Material family
  const materialPatterns: Array<[RegExp, MaterialFamily]> = [
    [/\b(?:denim)\b/, "Denim"],
    [/\b(?:fleece|hooded|heavyweight sweat)\b/, "Fleece"],
    [/\b(?:linen(?: blend)?)\b/, "Linen Blend"],
    [/\b(?:twill|chino)\b/, "Twill"],
    [/\b(?:cotton|jersey|oxford|poplin)\b/, "Cotton"],
  ];
  for (const [pattern, material] of materialPatterns) {
    if (pattern.test(text)) {
      setOnce(`Material family: ${material}`, () => {
        filters.materialFamily = material;
      });
      break;
    }
  }

  // Category
  if (/\b(?:t[- ]?shirts?|tees?|tshirts?)\b/.test(text)) {
    setOnce("Category: T-Shirts", () => {
      filters.category = "T-Shirts";
    });
  } else if (/\b(?:hoodies?|hoodie|sweatshirts?)\b/.test(text)) {
    setOnce("Category: Hoodies", () => {
      filters.category = "Hoodies";
    });
  } else if (/\b(?:jeans?|denim pants?)\b/.test(text)) {
    setOnce("Category: Jeans", () => {
      filters.category = "Jeans";
    });
  } else if (/\b(?:shirts?)\b/.test(text)) {
    setOnce("Category: Shirts", () => {
      filters.category = "Shirts";
    });
  } else if (/\b(?:trousers?|pants?|chinos?)\b/.test(text)) {
    setOnce("Category: Trousers", () => {
      filters.category = "Trousers";
    });
  } else if (/\b(?:tops?|upper body)\b/.test(text)) {
    // "tops" is an umbrella term, not a single catalog category.
  }

  // Fit type: strip fit phrases first, then match remaining words.
  const fitText = text
    .replace(/\b(?:slim|regular|relaxed|oversized)[- ]fit\b/g, (match) => ` ${match.split(/[- ]/)[0]} `)
    .replace(/\bfit\b/g, " ");

  if (/\b(?:oversized|oversize|baggy)\b/.test(fitText)) {
    setOnce("Fit: Oversized", () => {
      filters.fitType = "oversized";
    });
  } else if (/\brelaxed\b/.test(fitText)) {
    setOnce("Fit: Relaxed", () => {
      filters.fitType = "relaxed";
    });
  } else if (/\b(?:slim|skinny)\b/.test(fitText)) {
    setOnce("Fit: Slim", () => {
      filters.fitType = "slim";
    });
  } else if (/\bregular\b/.test(fitText)) {
    setOnce("Fit: Regular", () => {
      filters.fitType = "regular";
    });
  }

  // Brand
  const brandAliases: Array<[RegExp, string, string]> = [
    [/\bh&m\b|\bhm\b/, "hm", "H&M"],
    [/\bzara\b/, "zara", "Zara"],
    [/\bnike\b/, "nike", "Nike"],
    [/\badidas\b/, "adidas", "Adidas"],
    [/\blevi'?s\b/, "levis", "Levi's"],
    [/\buniqlo\b/, "uniqlo", "Uniqlo"],
    [/\bpuma\b/, "puma", "Puma"],
    [/\brare rabbit\b/, "rare-rabbit", "Rare Rabbit"],
    [/\bsnitch\b/, "snitch", "Snitch"],
    [/\bbewakoof\b/, "bewakoof", "Bewakoof"],
  ];
  for (const [pattern, brandId, brandName] of brandAliases) {
    if (pattern.test(text)) {
      setOnce(`Brand: ${brandName}`, () => {
        filters.brandId = brandId;
      });
      break;
    }
  }

  // Size availability
  const sizeMatch = text.match(/\bsize\s+(xxs|xs|s|m|l|xl|xxl|28|30|32|34|36|38)\b/);
  if (sizeMatch) {
    const size = sizeMatch[1].toUpperCase();
    setOnce(`Size available: ${size}`, () => {
      filters.size = size;
    });
  }

  // Clean ignored filler words so the UI can explain what was not used.
  const stopWords = new Set([
    "find", "show", "me", "a", "an", "the", "with", "and", "for", "in", "of", "that", "have", "has", "to", "i", "want", "some", "my", "is", "are", "on", "at", "look", "looking", "please", "fit", "fitting", "good", "best", "pair", "piece",
  ]);
  const ignoredText = text
    .split(/\s+/)
    .map((word) => word.replace(/[^a-z0-9₹]/g, ""))
    .filter((word) => word.length > 1 && !stopWords.has(word))
    .join(" ");

  return { filters, detected, ignoredText };
}

export function applyFilters(filters: DiscoverFilters, products: Product[] = PRODUCTS): Product[] {
  return products.filter((product) => {
    if (filters.brandId !== "all" && product.brandId !== filters.brandId) return false;
    if (filters.category !== "all" && product.category !== filters.category) return false;
    if (filters.colorFamily !== "all" && product.colorFamily !== filters.colorFamily) return false;
    if (filters.fitType !== "all" && product.fitType !== filters.fitType) return false;
    if (product.price > filters.maxPrice) return false;
    if (filters.size !== "all" && !product.availableSizes.includes(filters.size)) return false;
    if (filters.materialFamily !== "all" && product.materialFamily !== filters.materialFamily) return false;
    if (filters.shoulderFit !== "all") {
      if (!TOP_CATEGORIES.includes(product.category)) return false;
      if (product.shoulderFit !== filters.shoulderFit) return false;
    }
    if (filters.lengthFit !== "all" && product.lengthFit !== filters.lengthFit) return false;
    return true;
  });
}

export interface RankedProduct {
  product: Product;
  recommendation: SizeRecommendationResult | null;
  rankScore: number;
}

export function rankProductsByFit(
  filters: DiscoverFilters,
  profile: FitProfile | null,
  fitMemory: FitMemoryEntry[],
  products: Product[] = PRODUCTS,
): RankedProduct[] {
  const filtered = applyFilters(filters, products);
  const ranked: RankedProduct[] = filtered.map((product) => {
    const recommendation = profile ? recommendSize(profile, product, fitMemory) : null;
    const rankScore = recommendation && recommendation.available ? recommendation.confidence : -1;
    return { product, recommendation, rankScore };
  });

  return ranked.sort((a, b) => {
    if (b.rankScore !== a.rankScore) return b.rankScore - a.rankScore;
    return a.product.price - b.product.price;
  });
}

export const EXAMPLE_QUERIES = [
  "Find black oversized T-shirts with a relaxed shoulder fit and regular length",
  "Relaxed fit beige trousers under ₹2,500 in linen blend",
  "Regular fit blue jeans from Levi's under ₹4,000",
  "Slim fit white shirts for the office",
];

export function filterChips(filters: DiscoverFilters): string[] {
  const chips: string[] = [];
  if (filters.brandId !== "all") chips.push(filters.brandId);
  if (filters.category !== "all") chips.push(filters.category);
  if (filters.fitType !== "all") chips.push(filters.fitType);
  return chips;
}

export function categoryGroupOptions(): Array<Category | "all"> {
  return ["all", ...CATEGORIES];
}
