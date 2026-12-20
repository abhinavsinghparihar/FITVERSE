export const FIT_PREFERENCES = ["slim", "regular", "relaxed", "oversized"] as const;
export type FitPreference = (typeof FIT_PREFERENCES)[number];

export const CATEGORIES = ["T-Shirts", "Shirts", "Jeans", "Trousers", "Hoodies"] as const;
export type Category = (typeof CATEGORIES)[number];

export const TOP_CATEGORIES: readonly Category[] = ["T-Shirts", "Shirts", "Hoodies"];
export const BOTTOM_CATEGORIES: readonly Category[] = ["Jeans", "Trousers"];

export function isTopCategory(category: Category): boolean {
  return category === "T-Shirts" || category === "Shirts" || category === "Hoodies";
}

export const ALPHA_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export const NUMERIC_SIZES = ["28", "30", "32", "34", "36", "38"] as const;
export type AlphaSize = (typeof ALPHA_SIZES)[number];
export type NumericSize = (typeof NUMERIC_SIZES)[number];

export const TOP_DIMENSIONS = ["chest", "shoulder", "length"] as const;
export const BOTTOM_DIMENSIONS = ["waist", "hip", "inseam"] as const;
export type Dimension = (typeof TOP_DIMENSIONS)[number] | (typeof BOTTOM_DIMENSIONS)[number];

export type SizeSpec = Partial<Record<Dimension, number>>;
export type SizeChart = Record<string, SizeSpec>;

export type UnitSystem = "cm" | "in";

export type CategoryFocus = "tops" | "bottoms" | "both";

export interface FitProfile {
  id: string;
  heightCm: number;
  weightKg: number;
  chestCm?: number;
  waistCm?: number;
  hipCm?: number;
  shoulderCm?: number;
  inseamCm?: number;
  fitPreference: FitPreference;
  categoryFocus: CategoryFocus;
  updatedAt: string;
  isSample?: boolean;
}

export type Tightness = "too-tight" | "perfect" | "too-loose";
export type LengthFeel = "too-short" | "perfect" | "too-long";

export interface FitFeedbackValues {
  chest?: Tightness;
  shoulders?: Tightness;
  length?: LengthFeel;
  waist?: Tightness;
}

export interface FitMemoryEntry {
  id: string;
  productId: string;
  productName: string;
  brandId: string;
  category: Category;
  fitType: FitPreference;
  purchasedSize?: string;
  feedback: FitFeedbackValues;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export type BrandOrigin = "Global" | "India";
export type VerificationStatus = "demo" | "verified" | "pending";
export type ColorFamily = "Black" | "White" | "Blue" | "Beige" | "Grey";
export type MaterialFamily = "Cotton" | "Denim" | "Fleece" | "Linen Blend" | "Twill";
export type ShoulderFit = "Structured" | "Regular" | "Relaxed" | "Dropped";
export type LengthFit = "Cropped" | "Regular" | "Longline";

export interface Brand {
  id: string;
  name: string;
  monogram: string;
  origin: BrandOrigin;
  positioning: string;
  alphaSizes: string[];
  numericSizes: string[];
  offsets: {
    chest: number;
    shoulder: number;
    length: number;
    waist: number;
    hip: number;
    inseam: number;
  };
}

export interface Product {
  id: string;
  slug: string;
  brandId: string;
  name: string;
  category: Category;
  fitType: FitPreference;
  colorName: string;
  colorFamily: ColorFamily;
  colorHex: string;
  price: number;
  currency: "INR";
  material: string;
  materialFamily: MaterialFamily;
  availableSizes: string[];
  sizeChart: SizeChart;
  shoulderFit: ShoulderFit | null;
  lengthFit: LengthFit;
  description: string;
  imageKey: string;
  measurementSource: string;
  verificationStatus: VerificationStatus;
  lastCheckedAt: string;
}

export interface DimensionComparison {
  dimension: Dimension;
  label: string;
  bodyCm: number | null;
  targetCm: number;
  garmentCm: number;
  differenceCm: number;
  matchPercent: number;
  status: "tight" | "close" | "roomy";
}

export interface SizeEvaluation {
  size: string;
  fitScore: number;
  confidence: number;
  isBest: boolean;
  isAlternative: boolean;
  comparisons: DimensionComparison[];
  weightedDifferenceCm: number;
}

export interface MemoryAdjustmentSummary {
  applied: boolean;
  totalWeight: number;
  byDimension: Partial<Record<Dimension, number>>;
  reasons: string[];
  entryCount: number;
}

export interface SizeRecommendation {
  available: true;
  productId: string;
  recommendedSize: string;
  alternativeSize: string | null;
  confidence: number;
  fitScore: number;
  confidenceLabel: "High" | "Medium" | "Low";
  isEstimate: boolean;
  dataLabel: string;
  verificationStatus: VerificationStatus;
  measurementSource: string;
  explanation: string;
  betweenSizes: boolean;
  sizeNote: string | null;
  comparisons: DimensionComparison[];
  evaluations: SizeEvaluation[];
  memory: MemoryAdjustmentSummary;
  missingMeasurements: string[];
  dataCoverage: number;
}

export interface SizeRecommendationUnavailable {
  available: false;
  productId: string;
  reason: string;
  dataLabel: string;
  verificationStatus: VerificationStatus;
}

export type SizeRecommendationResult = SizeRecommendation | SizeRecommendationUnavailable;
