import assert from "node:assert/strict";
import { BRANDS, getBrandSizes } from "../src/data/brands";
import { PRODUCTS, PRODUCT_MAP } from "../src/data/products";
import { recommendSize } from "../src/lib/engine";
import { DEMO_PROFILE } from "../src/lib/profile";
import { parseFitQuery, applyFilters, DEFAULT_FILTERS, rankProductsByFit } from "../src/lib/search";
import { translateSize } from "../src/lib/translator";
import type { FitMemoryEntry } from "../src/lib/types";

const hmTee = PRODUCT_MAP["hm-everyday-tee"];
const nikeTee = PRODUCT_MAP["nike-club-oversized-tee"];
const hmJeans = PRODUCT_MAP["hm-straight-jeans"];

assert.equal(BRANDS.length, 10);
assert.equal(PRODUCTS.length, 50);

const base = recommendSize(DEMO_PROFILE, hmTee, []);
assert.equal(base.available, true);
if (!base.available) throw new Error("Expected H&M tee recommendation");
console.log("H&M tee:", base.recommendedSize, base.alternativeSize, base.confidence + "%", base.explanation);
assert.ok(base.comparisons.length === 3);
assert.ok(base.confidence > 70 && base.confidence <= 98);
assert.equal(base.isEstimate, true);
assert.match(base.dataLabel, /Demo/);

const memory: FitMemoryEntry[] = [
  {
    id: "sample-1",
    productId: "hm-everyday-tee",
    productName: "Everyday Regular Fit Tee",
    brandId: "hm",
    category: "T-Shirts",
    fitType: "regular",
    feedback: { chest: "too-tight", length: "too-short", shoulders: "perfect" },
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    isSample: true,
  },
];
const adjusted = recommendSize(DEMO_PROFILE, hmTee, memory);
assert.equal(adjusted.available, true);
if (!adjusted.available) throw new Error("Expected adjusted recommendation");
console.log("With memory:", adjusted.recommendedSize, adjusted.confidence + "%", adjusted.memory);
assert.equal(adjusted.memory.applied, true);
assert.ok((adjusted.memory.byDimension.chest ?? 0) > 0);
assert.ok((adjusted.memory.byDimension.length ?? 0) > 0);
assert.equal(DEMO_PROFILE.chestCm, 90, "Fit Memory must not mutate body measurements");

const nikeRec = recommendSize(DEMO_PROFILE, nikeTee, []);
assert.equal(nikeRec.available, true);
if (!nikeRec.available) throw new Error("Expected Nike tee recommendation");
console.log("Nike oversized tee:", nikeRec.recommendedSize, nikeRec.confidence + "%", nikeRec.comparisons);

const jeansRec = recommendSize(DEMO_PROFILE, hmJeans, []);
assert.equal(jeansRec.available, true);
if (!jeansRec.available) throw new Error("Expected jeans recommendation");
console.log("H&M jeans (waist-led, sample profile has no hip/inseam):", jeansRec.recommendedSize, jeansRec.confidence + "%", "coverage", jeansRec.dataCoverage + "%", jeansRec.missingMeasurements);
assert.ok(jeansRec.missingMeasurements.includes("Hip"));
assert.ok(jeansRec.dataCoverage < 100);

const unavailable = recommendSize(DEMO_PROFILE, { ...hmTee, id: "empty", sizeChart: {}, availableSizes: [] }, []);
assert.equal(unavailable.available, false);

const translation = translateSize({ sourceBrandId: "hm", targetBrandId: "zara", category: "T-Shirts", size: "M" });
assert.equal(translation.available, true);
if (!translation.available) throw new Error("Expected translation");
console.log("Translate H&M M -> Zara:", translation.headline, "compatibility", translation.match.compatibility + "%", translation.match.differences);
assert.equal(translation.match.size, "M");

const parsed = parseFitQuery("Find black oversized T-shirts with a relaxed shoulder fit and regular length");
console.log("Parsed example query:", parsed);
assert.equal(parsed.filters.category, "T-Shirts");
assert.equal(parsed.filters.colorFamily, "Black");
assert.equal(parsed.filters.fitType, "oversized");
assert.equal(parsed.filters.shoulderFit, "Relaxed");
assert.equal(parsed.filters.lengthFit, "Regular");
const matches = applyFilters(parsed.filters);
console.log("Exact matches:", matches.map((product) => product.id));
assert.ok(matches.length >= 3);
assert.ok(matches.every((product) => product.colorFamily === "Black" && product.fitType === "oversized"));

const parsedPrice = parseFitQuery("Relaxed fit beige trousers under ₹2,500 in linen blend");
console.log("Parsed price query:", parsedPrice);
assert.equal(parsedPrice.filters.category, "Trousers");
assert.equal(parsedPrice.filters.fitType, "relaxed");
assert.equal(parsedPrice.filters.colorFamily, "Beige");
assert.equal(parsedPrice.filters.materialFamily, "Linen Blend");
assert.equal(parsedPrice.filters.maxPrice, 2500);

const ranked = rankProductsByFit({ ...DEFAULT_FILTERS, category: "T-Shirts" }, DEMO_PROFILE, []);
assert.equal(ranked.length, 10);
for (let i = 1; i < ranked.length; i += 1) {
  assert.ok(ranked[i - 1].rankScore >= ranked[i].rankScore, "Results must be ranked by fit confidence");
}

console.log("\nAll engine checks passed.");
console.log("Brand tee sizes for demo profile:");
for (const brand of BRANDS) {
  const tee = PRODUCTS.find((product) => product.brandId === brand.id && product.category === "T-Shirts");
  if (!tee) continue;
  const rec = recommendSize(DEMO_PROFILE, tee, []);
  if (rec.available) console.log(`  ${brand.name.padEnd(12)} ${tee.fitType.padEnd(9)} -> ${rec.recommendedSize.padEnd(3)} alt ${rec.alternativeSize ?? "-"}  ${rec.confidence}%`);
}
console.log("Brand jeans sizes for demo profile:");
for (const brand of BRANDS) {
  const jeans = PRODUCTS.find((product) => product.brandId === brand.id && product.category === "Jeans");
  if (!jeans) continue;
  const rec = recommendSize(DEMO_PROFILE, jeans, []);
  if (rec.available) console.log(`  ${brand.name.padEnd(12)} ${jeans.fitType.padEnd(9)} -> ${rec.recommendedSize.padEnd(3)} alt ${rec.alternativeSize ?? "-"}  ${rec.confidence}% (coverage ${rec.dataCoverage}%)`);
}
console.log("Sizes per brand check:", BRANDS.map((b) => `${b.id}:${getBrandSizes(b.id, "T-Shirts").length}`).join(" "));
