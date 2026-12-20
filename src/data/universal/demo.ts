import type { FamilyState, FeedbackEntry, GrowthRecord, Member, MemberData } from "../../lib/universal/types";
import { recommendForProduct } from "../../lib/universal/engine";
import { emptyMemberData } from "../../lib/universal/store";
import { PRODUCT_MAP } from "./catalog";

/**
 * DEMO WORKSPACE
 * --------------
 * Five fictional people for judges and first-time visitors. Every record is
 * flagged `isDemo` / `isSample` and labelled "DEMO DATA" in the interface.
 * Nothing here describes a real person.
 */

const T0 = "2026-12-01T09:00:00.000Z";

export const DEMO_IDS = {
  men: "demo-rohan",
  women: "demo-priya",
  kidsSmall: "demo-aarav",
  unisex: "demo-sam",
  kidsBig: "demo-meera",
} as const;

function member(m: Omit<Member, "createdAt" | "updatedAt" | "isDemo" | "unit">): Member {
  return { ...m, unit: "cm", isDemo: true, createdAt: T0, updatedAt: T0 };
}

export function demoMembers(): Member[] {
  return [
    member({
      id: DEMO_IDS.men,
      name: "Rohan (Demo)",
      relation: "self",
      segment: "men",
      measurements: { heightCm: 175, weightKg: 72, chestCm: 96, waistCm: 82, hipCm: 98, shoulderCm: 44, sleeveCm: 63, inseamCm: 80 },
      fitPreference: "regular",
      shoppingFor: ["tops", "bottoms", "footwear"],
      foot: { lengthMm: 262, widthMm: 100, shoeFit: "regular" },
    }),
    member({
      id: DEMO_IDS.women,
      name: "Priya (Demo)",
      relation: "partner",
      segment: "women",
      measurements: { heightCm: 162, weightKg: 56, chestCm: 88, underbustCm: 74, waistCm: 70, hipCm: 96, shoulderCm: 37, sleeveCm: 58, inseamCm: 76 },
      fitPreference: "regular",
      shoppingFor: ["tops", "bottoms", "dresses", "footwear"],
      foot: { lengthMm: 235, widthMm: 90, shoeFit: "regular" },
    }),
    member({
      id: DEMO_IDS.kidsSmall,
      name: "Aarav (Demo)",
      relation: "child",
      segment: "kids",
      ageGroup: "6-8",
      measurements: { heightCm: 125, weightKg: 24, chestCm: 60, waistCm: 55, hipCm: 66, shoulderCm: 30, sleeveCm: 48 },
      fitPreference: "regular",
      shoppingFor: ["tops", "bottoms", "footwear"],
      foot: { lengthMm: 185, shoeFit: "regular" },
    }),
    member({
      id: DEMO_IDS.unisex,
      name: "Sam (Demo)",
      relation: "sibling",
      segment: "unisex",
      measurements: { heightCm: 170, chestCm: 92, waistCm: 78, hipCm: 96, shoulderCm: 43, sleeveCm: 62, inseamCm: 77 },
      fitPreference: "oversized",
      shoppingFor: ["tops", "bottoms", "footwear"],
      foot: { lengthMm: 250, shoeFit: "roomy" },
    }),
    member({
      id: DEMO_IDS.kidsBig,
      name: "Meera (Demo)",
      relation: "child",
      segment: "kids",
      ageGroup: "9-12",
      measurements: { heightCm: 143, chestCm: 68, waistCm: 61, hipCm: 78, shoulderCm: 35 },
      fitPreference: "relaxed",
      shoppingFor: ["tops", "bottoms", "dresses", "footwear"],
      foot: { lengthMm: 218, shoeFit: "regular" },
    }),
  ];
}

function g(id: string, date: string, heightCm: number, extra: Partial<GrowthRecord> = {}): GrowthRecord {
  return { id, date, heightCm, isSample: true, ...extra };
}

function demoFeedback(): Record<string, FeedbackEntry[]> {
  const entry = (id: string, memberKey: string, productId: string, feedback: FeedbackEntry["feedback"], size: string): FeedbackEntry | null => {
    const p = PRODUCT_MAP[productId];
    if (!p) return null;
    return {
      id: `${memberKey}-${id}`,
      productId: p.id,
      productName: p.name,
      brandId: p.brandId,
      segment: p.segment,
      category: p.category,
      fitType: p.fitType,
      purchasedSize: size,
      feedback,
      createdAt: "2026-12-02T10:30:00.000Z",
      updatedAt: "2026-12-02T10:30:00.000Z",
      isSample: true,
    };
  };
  const clean = (list: Array<FeedbackEntry | null>) => list.filter((e): e is FeedbackEntry => e !== null);
  return {
    [DEMO_IDS.men]: clean([entry("fb1", "rohan", "hm-everyday-tee", { chest: "too-tight", shoulder: "perfect", length: "too-short" }, "M")]),
    [DEMO_IDS.women]: clean([entry("fb1", "priya", "zara-women-fitted-knit-midi-dress", { chest: "perfect", waist: "too-tight" }, "S")]),
    [DEMO_IDS.kidsSmall]: clean([entry("fb1", "aarav", "hm-kids-kids-printed-tee", { chest: "too-tight", length: "too-short" }, "6-7Y")]),
    [DEMO_IDS.unisex]: clean([
      entry("fb1", "sam", "nike-unisex-club-fleece-pullover-hoodie", { chest: "perfect", shoulder: "perfect", length: "perfect" }, "L"),
      entry("fb2", "sam", "hm-unisex-loose-fit-hoodie", { chest: "perfect", sleeve: "too-long" }, "L"),
    ]),
    [DEMO_IDS.kidsBig]: [],
  };
}

export function buildDemoState(): FamilyState {
  const members = demoMembers();
  const feedback = demoFeedback();
  const growth: Record<string, GrowthRecord[]> = {
    [DEMO_IDS.kidsSmall]: [
      g("g-a1", "2026-06-15", 118.5, { weightKg: 21.5, chestCm: 57.5, footLengthMm: 172 }),
      g("g-a2", "2026-08-15", 121, { weightKg: 22.5, chestCm: 58.5, footLengthMm: 177 }),
      g("g-a3", "2026-10-15", 123.5, { weightKg: 23.5, chestCm: 59.5, footLengthMm: 181 }),
      g("g-a4", "2026-12-10", 127.5, { weightKg: 24.5, chestCm: 62, footLengthMm: 190, note: "Measured after the school health check." }),
    ],
    [DEMO_IDS.kidsBig]: [
      g("g-m1", "2026-07-01", 139.5, { chestCm: 66, footLengthMm: 212 }),
      g("g-m2", "2026-10-01", 141.5, { chestCm: 67, footLengthMm: 215 }),
      g("g-m3", "2026-12-05", 143, { chestCm: 68, footLengthMm: 218 }),
    ],
  };
  const saved: Record<string, string[]> = {
    [DEMO_IDS.men]: ["hm-everyday-tee", "levis-501-jeans", "hm-men-regular-fit-bomber-jacket"],
    [DEMO_IDS.women]: ["zara-women-fitted-knit-midi-dress", "levis-women-straight-ankle-jeans", "bata-women-shoe-ballet-flats"],
    [DEMO_IDS.kidsSmall]: ["hm-kids-kids-printed-tee", "nike-kids-shoe-star-runner-kids"],
    [DEMO_IDS.unisex]: ["nike-unisex-club-fleece-pullover-hoodie", "adidas-unisex-shoe-samba-og"],
    [DEMO_IDS.kidsBig]: ["biba-kids-girls-cotton-frock"],
  };

  const data: Record<string, MemberData> = {};
  for (const m of members) {
    const d = emptyMemberData();
    d.feedback = feedback[m.id] ?? [];
    d.growth = growth[m.id] ?? [];
    d.saved = (saved[m.id] ?? []).filter((id) => PRODUCT_MAP[id] || id.includes("-shoe-"));
    const recentIds = d.saved.filter((id) => PRODUCT_MAP[id]).slice(0, 3);
    d.recents = recentIds.flatMap((id, i) => {
      const p = PRODUCT_MAP[id];
      const r = recommendForProduct(m, p, d.feedback);
      return r.available
        ? [{ productId: id, recommendedSize: r.recommendedSize, alternativeSize: r.alternativeSize, fitScore: r.fitScore, createdAt: `2026-12-1${8 - i}T09:00:00.000Z` }]
        : [];
    });
    d.comparisons = [
      { id: `cmp-${m.id}`, fromBrandId: "hm", fromSize: m.segment === "kids" ? "6-7Y" : "M", toBrandId: "zara", toSize: m.segment === "kids" ? "6-7Y" : "M", segment: m.segment === "unisex" ? "men" : m.segment, category: "tshirts", score: 90, createdAt: "2026-12-17T10:00:00.000Z" },
    ];
    data[m.id] = d;
  }
  return { version: 2, activeMemberId: DEMO_IDS.men, members, data };
}
