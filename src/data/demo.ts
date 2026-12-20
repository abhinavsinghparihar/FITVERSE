import { PRODUCT_MAP, PRODUCTS } from "./products";
import { DEMO_PROFILE } from "@/lib/profile";
import { recommendSize } from "@/lib/engine";
import type { FitMemoryEntry } from "@/lib/types";

/**
 * Sample workspace records for judges and first-time visitors.
 * Every record here is clearly labelled as sample data in the UI.
 */

export const SAMPLE_FIT_MEMORY: FitMemoryEntry[] = [
  {
    id: "sample-feedback-hm-tee",
    productId: "hm-everyday-tee",
    productName: "Everyday Regular Fit Tee",
    brandId: "hm",
    category: "T-Shirts",
    fitType: "regular",
    purchasedSize: "M",
    feedback: {
      chest: "too-tight",
      shoulders: "perfect",
      length: "too-short",
    },
    createdAt: "2026-12-02T10:30:00.000Z",
    updatedAt: "2026-12-02T10:30:00.000Z",
    isSample: true,
  },
];

export const SAMPLE_SAVED_PRODUCTS = ["hm-everyday-tee", "uniqlo-u-crew-tee", "levis-501-jeans"];

export interface RecentRecommendation {
  productId: string;
  recommendedSize: string;
  alternativeSize: string | null;
  confidence: number;
  createdAt: string;
}

export function buildSampleRecentRecommendations(): RecentRecommendation[] {
  const picks = ["hm-everyday-tee", "zara-essential-slim-tee", "levis-501-jeans"];
  const timestamps = ["2026-12-18T09:10:00.000Z", "2026-12-17T16:45:00.000Z", "2026-12-16T12:20:00.000Z"];
  const recs: RecentRecommendation[] = [];
  picks.forEach((productId, index) => {
    const product = PRODUCT_MAP[productId];
    if (!product) return;
    const rec = recommendSize(DEMO_PROFILE, product, SAMPLE_FIT_MEMORY);
    if (!rec.available) return;
    recs.push({
      productId,
      recommendedSize: rec.recommendedSize,
      alternativeSize: rec.alternativeSize,
      confidence: rec.confidence,
      createdAt: timestamps[index] ?? new Date().toISOString(),
    });
  });
  return recs;
}

export const SAMPLE_RECENT_RECOMMENDATIONS = buildSampleRecentRecommendations();

export function featuredProductsForCategory(category: string): typeof PRODUCTS {
  return PRODUCTS.filter((product) => product.category === category);
}
