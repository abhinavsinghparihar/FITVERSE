import type { Segment, UBrand } from "../../lib/universal/types";

/**
 * DEMO BRAND DIRECTORY
 * --------------------
 * Brand names identify the sizing systems being compared. They do not imply
 * partnership, endorsement or official data. Every garment and shoe
 * measurement in this project is SAMPLE DEMO DATA unless a record explicitly
 * carries `verificationStatus: "verified"` and a source.
 */

const ALL: Segment[] = ["men", "women", "kids", "unisex"];

export const UBRANDS: UBrand[] = [
  { id: "hm", name: "H&M", monogram: "H&M", origin: "Global", positioning: "Everyday high-street basics", segments: ALL, hasFootwear: false },
  { id: "zara", name: "Zara", monogram: "ZR", origin: "Global", positioning: "Trim, fashion-led cuts", segments: ["men", "women", "kids"], hasFootwear: false },
  { id: "nike", name: "Nike", monogram: "NK", origin: "Global", positioning: "Sportswear and sneakers", segments: ALL, hasFootwear: true },
  { id: "adidas", name: "Adidas", monogram: "AD", origin: "Global", positioning: "Relaxed performance staples", segments: ALL, hasFootwear: true },
  { id: "levis", name: "Levi's", monogram: "LV", origin: "Global", positioning: "Denim-first, true-to-waist sizing", segments: ["men", "women", "kids", "unisex"], hasFootwear: false },
  { id: "uniqlo", name: "Uniqlo", monogram: "UQ", origin: "Global", positioning: "Minimal, consistent basics", segments: ALL, hasFootwear: false },
  { id: "puma", name: "Puma", monogram: "PM", origin: "Global", positioning: "Sport-lifestyle fits", segments: ALL, hasFootwear: true },
  { id: "rare-rabbit", name: "Rare Rabbit", monogram: "RR", origin: "India", positioning: "Premium Indian menswear", segments: ["men"], hasFootwear: false },
  { id: "snitch", name: "Snitch", monogram: "SN", origin: "India", positioning: "Trend-led Indian menswear", segments: ["men", "unisex"], hasFootwear: false },
  { id: "bewakoof", name: "Bewakoof", monogram: "BW", origin: "India", positioning: "Casual and graphic Indian fashion", segments: ["men", "women", "unisex"], hasFootwear: false },
  { id: "biba", name: "Biba", monogram: "BB", origin: "India", positioning: "Indian womenswear and dresses", segments: ["women", "kids"], hasFootwear: false },
  { id: "firstcry", name: "FirstCry", monogram: "FC", origin: "India", positioning: "Baby and kids clothing", segments: ["kids"], hasFootwear: true },
  { id: "bata", name: "Bata", monogram: "BA", origin: "India", positioning: "Everyday and formal footwear", segments: ["men", "women", "kids"], hasFootwear: true },
  { id: "campus", name: "Campus", monogram: "CP", origin: "India", positioning: "Affordable sports footwear", segments: ["men", "women", "kids", "unisex"], hasFootwear: true },
];

export const UBRAND_MAP: Record<string, UBrand> = Object.fromEntries(UBRANDS.map((b) => [b.id, b]));

export function getUBrand(id: string): UBrand | undefined {
  return UBRAND_MAP[id];
}

/** Per-brand offsets (cm) applied to sample base charts so brands differ in a transparent way. */
export const BRAND_OFFSETS: Record<string, { upper: number; shoulder: number; length: number; lower: number; inseam: number; shoeMm: number }> = {
  hm: { upper: 0, shoulder: 0, length: 0, lower: 0, inseam: 0, shoeMm: 0 },
  zara: { upper: -2, shoulder: -0.6, length: 1.2, lower: -1, inseam: 0.5, shoeMm: 0 },
  nike: { upper: 4, shoulder: 0.8, length: 1, lower: 1, inseam: 0, shoeMm: 2 },
  adidas: { upper: 2, shoulder: 0.4, length: 0.6, lower: 0.3, inseam: 0, shoeMm: 1 },
  levis: { upper: 2, shoulder: 0.3, length: 0, lower: 0.5, inseam: 1.2, shoeMm: 0 },
  uniqlo: { upper: 0.5, shoulder: 0.2, length: 0.3, lower: 0.2, inseam: 0.3, shoeMm: 0 },
  puma: { upper: 3, shoulder: 0.6, length: 0.5, lower: 0.8, inseam: 0, shoeMm: 1 },
  "rare-rabbit": { upper: -1.5, shoulder: -0.4, length: 0.8, lower: -0.8, inseam: 0.6, shoeMm: 0 },
  snitch: { upper: -1, shoulder: -0.3, length: 0.6, lower: -0.5, inseam: 0.4, shoeMm: 0 },
  bewakoof: { upper: 3, shoulder: 0.9, length: 0.8, lower: 0.8, inseam: -0.4, shoeMm: 0 },
  biba: { upper: 1, shoulder: 0.2, length: 1.5, lower: 0.6, inseam: 0, shoeMm: 0 },
  firstcry: { upper: 1.5, shoulder: 0.3, length: 0.5, lower: 1, inseam: 0, shoeMm: 0 },
  bata: { upper: 0, shoulder: 0, length: 0, lower: 0, inseam: 0, shoeMm: -1 },
  campus: { upper: 0, shoulder: 0, length: 0, lower: 0, inseam: 0, shoeMm: 0.5 },
};
