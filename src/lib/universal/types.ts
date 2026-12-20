/**
 * FITVERSE universal model
 * ------------------------
 * Shared types for the Men / Women / Kids / Unisex platform. All body
 * measurements are stored in centimetres (weight in kilograms, foot length in
 * millimetres). Units are a display concern only (see units.ts).
 */

export const SEGMENTS = ["men", "women", "kids", "unisex"] as const;
export type Segment = (typeof SEGMENTS)[number];

export const SEGMENT_LABELS: Record<Segment, string> = {
  men: "Men",
  women: "Women",
  kids: "Kids",
  unisex: "Unisex",
};

export const FIT_PREFS = ["slim", "regular", "relaxed", "oversized"] as const;
export type FitPref = (typeof FIT_PREFS)[number];

export const FIT_PREF_LABELS: Record<FitPref, string> = {
  slim: "Slim",
  regular: "Regular",
  relaxed: "Relaxed",
  oversized: "Oversized",
};

export const FIT_PREF_HELP: Record<FitPref, string> = {
  slim: "Close to the body with a clean silhouette.",
  regular: "A balanced everyday fit with comfortable room.",
  relaxed: "Extra ease through the chest, waist and sleeve.",
  oversized: "Deliberately roomy with a dropped, modern shape.",
};

export type UnitSystem = "cm" | "in";

export const AGE_GROUPS = ["0-2", "3-5", "6-8", "9-12", "13-15", "16-17"] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

export const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  "0-2": "0–2 years",
  "3-5": "3–5 years",
  "6-8": "6–8 years",
  "9-12": "9–12 years",
  "13-15": "13–15 years",
  "16-17": "16–17 years",
};

/** Body measurement dimensions a garment can be compared on. */
export const DIMENSIONS = ["chest", "shoulder", "sleeve", "length", "waist", "hip", "inseam"] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export type GarmentSpec = Partial<Record<Dimension, number>>;
export type SizeChart = Record<string, GarmentSpec>;

/** Everything is optional so people can skip measurements they do not have. */
export interface Measurements {
  heightCm?: number;
  weightKg?: number;
  chestCm?: number; // bust for women
  underbustCm?: number;
  waistCm?: number;
  hipCm?: number;
  shoulderCm?: number;
  sleeveCm?: number;
  inseamCm?: number;
}

export type MeasurementKey = keyof Measurements;

export const SHOPPING_FOCUS = ["tops", "bottoms", "dresses", "footwear"] as const;
export type ShoppingFocus = (typeof SHOPPING_FOCUS)[number];

export const SHOPPING_FOCUS_LABELS: Record<ShoppingFocus, string> = {
  tops: "Tops",
  bottoms: "Bottoms",
  dresses: "Dresses",
  footwear: "Footwear",
};

export const SHOE_FITS = ["snug", "regular", "roomy"] as const;
export type ShoeFit = (typeof SHOE_FITS)[number];

export const SHOE_FIT_LABELS: Record<ShoeFit, string> = {
  snug: "Snug",
  regular: "Regular",
  roomy: "Roomy",
};

export const FOOT_WIDTHS = ["narrow", "regular", "wide"] as const;
export type FootWidth = (typeof FOOT_WIDTHS)[number];

export interface FootProfile {
  lengthMm?: number;
  widthMm?: number; // optional ball-of-foot width
  shoeFit: ShoeFit;
}

export const RELATIONS = ["self", "child", "partner", "parent", "sibling", "other"] as const;
export type Relation = (typeof RELATIONS)[number];

export const RELATION_LABELS: Record<Relation, string> = {
  self: "Me",
  child: "Child",
  partner: "Partner",
  parent: "Parent",
  sibling: "Sibling",
  other: "Family member",
};

export interface Member {
  id: string;
  name: string;
  relation: Relation;
  segment: Segment;
  ageGroup?: AgeGroup; // kids only
  unit: UnitSystem;
  measurements: Measurements;
  fitPreference: FitPref;
  shoppingFor: ShoppingFocus[];
  foot: FootProfile;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

/* ---------- Clothing categories ---------- */

export const CATEGORY_IDS = [
  "tshirts",
  "shirts",
  "tops",
  "hoodies",
  "sweatshirts",
  "jackets",
  "jeans",
  "trousers",
  "shorts",
  "skirts",
  "leggings",
  "joggers",
  "dresses",
  "baby-clothes",
  "rompers",
  "school-uniforms",
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

/** Garment groups decide which body measurements matter. */
export type GarmentGroup = "top" | "bottom" | "dress" | "baby";

export interface CategoryDef {
  id: CategoryId;
  label: string;
  group: GarmentGroup;
  /** Dimensions that are scored against the body. */
  scored: Dimension[];
  /** Long-sleeve garments compare sleeve length. */
  stretch?: boolean;
}

export const CATEGORY_DEFS: Record<CategoryId, CategoryDef> = {
  tshirts: { id: "tshirts", label: "T-shirts", group: "top", scored: ["chest", "shoulder", "length"] },
  shirts: { id: "shirts", label: "Shirts", group: "top", scored: ["chest", "shoulder", "sleeve", "length"] },
  tops: { id: "tops", label: "Tops", group: "top", scored: ["chest", "shoulder", "length"] },
  hoodies: { id: "hoodies", label: "Hoodies", group: "top", scored: ["chest", "shoulder", "sleeve", "length"] },
  sweatshirts: { id: "sweatshirts", label: "Sweatshirts", group: "top", scored: ["chest", "shoulder", "sleeve", "length"] },
  jackets: { id: "jackets", label: "Jackets", group: "top", scored: ["chest", "shoulder", "sleeve", "length"] },
  jeans: { id: "jeans", label: "Jeans", group: "bottom", scored: ["waist", "hip", "inseam"] },
  trousers: { id: "trousers", label: "Trousers", group: "bottom", scored: ["waist", "hip", "inseam"] },
  shorts: { id: "shorts", label: "Shorts", group: "bottom", scored: ["waist", "hip"] },
  skirts: { id: "skirts", label: "Skirts", group: "bottom", scored: ["waist", "hip"] },
  leggings: { id: "leggings", label: "Leggings", group: "bottom", scored: ["waist", "hip", "inseam"], stretch: true },
  joggers: { id: "joggers", label: "Joggers", group: "bottom", scored: ["waist", "hip", "inseam"] },
  dresses: { id: "dresses", label: "Dresses", group: "dress", scored: ["chest", "waist", "hip"] },
  "baby-clothes": { id: "baby-clothes", label: "Baby clothes", group: "baby", scored: ["chest", "waist", "length"] },
  rompers: { id: "rompers", label: "Rompers", group: "baby", scored: ["chest", "waist", "length"] },
  "school-uniforms": { id: "school-uniforms", label: "School uniforms", group: "top", scored: ["chest", "shoulder", "sleeve", "length"] },
};

export const SEGMENT_CATEGORIES: Record<Segment, CategoryId[]> = {
  men: ["tshirts", "shirts", "jeans", "trousers", "hoodies", "jackets", "shorts"],
  women: ["tops", "tshirts", "shirts", "dresses", "jeans", "trousers", "skirts", "leggings", "jackets", "hoodies"],
  kids: ["baby-clothes", "rompers", "tshirts", "shirts", "dresses", "school-uniforms", "jeans", "trousers", "jackets", "hoodies"],
  unisex: ["tshirts", "hoodies", "sweatshirts", "jackets", "joggers"],
};

export function categoryLabel(id: CategoryId): string {
  return CATEGORY_DEFS[id].label;
}

/** Which shopping focus a category belongs to. */
export function focusForCategory(id: CategoryId): ShoppingFocus {
  const group = CATEGORY_DEFS[id].group;
  if (group === "bottom") return "bottoms";
  if (group === "dress") return "dresses";
  return "tops"; // top + baby
}

/* ---------- Catalog ---------- */

export type VerificationStatus = "verified" | "demo" | "pending";

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  verified: "Verified",
  demo: "Sample demo data",
  pending: "Pending verification",
};

export type ColorFamily = "Black" | "White" | "Blue" | "Beige" | "Grey" | "Green" | "Red" | "Pink" | "Navy";
export type ShoulderFit = "Structured" | "Regular" | "Relaxed" | "Dropped";
export type LengthFit = "Cropped" | "Regular" | "Longline";

export interface UBrand {
  id: string;
  name: string;
  monogram: string;
  origin: "Global" | "India";
  positioning: string;
  segments: Segment[];
  hasFootwear: boolean;
}

export interface UProduct {
  id: string;
  slug: string;
  brandId: string;
  name: string;
  segment: Segment;
  category: CategoryId;
  fitType: FitPref;
  colorName: string;
  colorFamily: ColorFamily;
  colorHex: string;
  price: number;
  currency: "INR";
  material: string;
  availableSizes: string[];
  sizeChart: SizeChart;
  shoulderFit: ShoulderFit | null;
  lengthFit: LengthFit;
  description: string;
  measurementSource: string;
  verificationStatus: VerificationStatus;
  /** Date the garment measurements were verified against an official source; null when never verified. */
  lastVerifiedAt: string | null;
  /** Date this record was last reviewed by FITVERSE. */
  lastCheckedAt: string;
}

export const SHOE_TYPES = ["sneakers", "formal", "sandals", "boots", "kids"] as const;
export type ShoeType = (typeof SHOE_TYPES)[number];

export const SHOE_TYPE_LABELS: Record<ShoeType, string> = {
  sneakers: "Sneakers",
  formal: "Formal shoes",
  sandals: "Sandals",
  boots: "Boots",
  kids: "Kids footwear",
};

export interface ShoeSize {
  /** UK/India size label, e.g. "8" or "8.5" */
  uk: number;
  insideLengthMm: number;
  insideWidthMm?: number;
}

export interface UShoe {
  id: string;
  slug: string;
  brandId: string;
  name: string;
  segment: Segment;
  shoeType: ShoeType;
  colorName: string;
  colorHex: string;
  price: number;
  currency: "INR";
  sizes: ShoeSize[];
  description: string;
  measurementSource: string;
  verificationStatus: VerificationStatus;
  lastVerifiedAt: string | null;
  lastCheckedAt: string;
}

/* ---------- Feedback / memory ---------- */

export type FeedbackValue = "too-tight" | "perfect" | "too-loose" | "too-short" | "too-long";

export const FEEDBACK_LABELS: Record<FeedbackValue, string> = {
  "too-tight": "Too tight",
  perfect: "Perfect",
  "too-loose": "Too loose",
  "too-short": "Too short",
  "too-long": "Too long",
};

export type FeedbackMap = Partial<Record<Dimension, FeedbackValue>>;

export interface FeedbackEntry {
  id: string;
  productId: string;
  productName: string;
  brandId: string;
  segment: Segment;
  category: CategoryId;
  fitType: FitPref;
  purchasedSize?: string;
  feedback: FeedbackMap;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export interface RecentRecommendation {
  productId: string;
  recommendedSize: string;
  alternativeSize: string | null;
  fitScore: number;
  createdAt: string;
}

export interface ComparisonEntry {
  id: string;
  fromBrandId: string;
  fromSize: string;
  toBrandId: string;
  toSize: string;
  segment: Segment;
  category: CategoryId;
  score: number;
  createdAt: string;
}

export interface GrowthRecord {
  id: string;
  date: string; // YYYY-MM-DD
  heightCm: number;
  weightKg?: number;
  chestCm?: number;
  waistCm?: number;
  footLengthMm?: number;
  note?: string;
  isSample?: boolean;
}

export interface MemberData {
  saved: string[];
  feedback: FeedbackEntry[];
  recents: RecentRecommendation[];
  comparisons: ComparisonEntry[];
  growth: GrowthRecord[];
}

export interface FamilyState {
  version: 2;
  activeMemberId: string | null;
  members: Member[];
  data: Record<string, MemberData>;
}
