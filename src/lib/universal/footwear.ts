import {
  SHOE_TYPE_LABELS,
  VERIFICATION_LABELS,
  type Member,
  type Segment,
  type ShoeFit,
  type ShoeType,
  type UShoe,
} from "./types";
import { NOT_ENOUGH_INFO, overallCompatibility, type Compatibility, type VerificationInfo } from "./engine";
import { round1 } from "./units";

/**
 * FITVERSE FOOTWEAR ENGINE
 * ------------------------
 * Completely separate from clothing sizing. It compares FOOT measurements
 * (length, optional width) with SHOE inside measurements.
 *
 * Generic size conversion uses a transparent formula based on the UK/India
 * "barleycorn" step (1/3 inch) and Paris points for EU. It is an
 * approximate reference, not any brand's official chart; brands differ.
 */

export type ShoeSystem = "uk-india" | "us" | "eu";

export const SHOE_SYSTEM_LABELS: Record<ShoeSystem, string> = {
  "uk-india": "India / UK",
  us: "US",
  eu: "EU",
};

export type LastKind = "men" | "women" | "kids";

export function lastKindFor(segment: Segment): LastKind {
  if (segment === "women") return "women";
  if (segment === "kids") return "kids";
  return "men"; // men and unisex use the men's scale
}

const UK_STEP_MM = 25.4 / 3;
const ADULT_ANCHOR = { uk: 3, footMm: 220 };
const KIDS_ANCHOR = { uk: 4, footMm: 120 };

function halfSize(value: number): number {
  return Math.round(value * 2) / 2;
}

function fmt(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** Kids use one continuous UK scale: 4–13.5 are child sizes, 14 = 1 youth, 14.5 = 1.5 youth, and so on. */
export function kidsLabel(value: number): string {
  return value >= 14 ? `${fmt(value - 13)}Y` : `${fmt(value)}C`;
}

export function footMmForUk(uk: number, kind: LastKind): number {
  const anchor = kind === "kids" ? KIDS_ANCHOR : ADULT_ANCHOR;
  return round1(anchor.footMm + (uk - anchor.uk) * UK_STEP_MM);
}

export function ukForFootMm(footMm: number, kind: LastKind): number {
  const anchor = kind === "kids" ? KIDS_ANCHOR : ADULT_ANCHOR;
  return anchor.uk + (footMm - anchor.footMm) / UK_STEP_MM;
}

export interface ShoeSizeSet {
  ukValue: number;
  uk: string;
  us: string;
  eu: string;
  footMm: number;
  kind: LastKind;
}

export function sizeSetFromUk(ukRaw: number, kind: LastKind): ShoeSizeSet {
  const uk = halfSize(ukRaw);
  const footMm = footMmForUk(uk, kind);
  if (kind === "kids") {
    const eu = halfSize(((footMm + 15) * 0.15));
    return { ukValue: uk, uk: kidsLabel(uk), us: kidsLabel(uk + 0.5), eu: fmt(eu), footMm, kind };
  }
  const eu = halfSize((footMm + 17) * 0.15);
  const us = kind === "women" ? uk + 2 : uk + 1;
  return { ukValue: uk, uk: fmt(uk), us: fmt(us), eu: fmt(eu), footMm, kind };
}

export function sizeSetFromFoot(footMm: number, kind: LastKind): ShoeSizeSet {
  return sizeSetFromUk(ukForFootMm(footMm, kind), kind);
}

/** Convert a size typed in one system into all three systems (nearest half size). */
export function convertShoeSize(system: ShoeSystem, value: number, kind: LastKind): ShoeSizeSet | null {
  if (!Number.isFinite(value) || value <= 0) return null;
  let uk: number;
  if (system === "uk-india") {
    uk = value;
  } else if (system === "us") {
    uk = kind === "women" ? value - 2 : kind === "men" ? value - 1 : value - 0.5;
  } else {
    const footMm = kind === "kids" ? value / 0.15 - 15 : value / 0.15 - 17;
    uk = ukForFootMm(footMm, kind);
  }
  const range = kind === "kids" ? [3, 20] : [1, 15];
  if (uk < range[0] || uk > range[1]) return null;
  return sizeSetFromUk(uk, kind);
}

/* ---------- Footwear recommendation ---------- */

export const SHOE_FIT_ALLOWANCE_MM: Record<ShoeFit, number> = { snug: 8, regular: 12, roomy: 16 };

const TYPE_ALLOWANCE_MM: Record<ShoeType, number> = { sneakers: 0, formal: -1, sandals: -3, boots: 2, kids: 0 };

/** Extra toe room guideline for growing feet. */
export const KIDS_GROWTH_ROOM_MM = 5;

export function targetInsideLengthMm(footMm: number, fit: ShoeFit, type: ShoeType, kind: LastKind): number {
  return round1(footMm + SHOE_FIT_ALLOWANCE_MM[fit] + TYPE_ALLOWANCE_MM[type] + (kind === "kids" ? KIDS_GROWTH_ROOM_MM : 0));
}

export type WidthStatus = "tight" | "fits" | "wide" | "unknown";

export interface ShoeEvaluation {
  uk: number;
  label: string;
  insideLengthMm: number;
  differenceMm: number;
  score: number;
}

export interface FootwearRecommendation {
  available: true;
  productId: string;
  recommended: ShoeSizeSet;
  alternative: ShoeSizeSet | null;
  fitScore: number;
  compatibility: Compatibility;
  targetInsideMm: number;
  insideLengthMm: number;
  toeRoomMm: number;
  width: { status: WidthStatus; differenceMm: number | null };
  headline: string;
  explanation: string;
  evaluations: ShoeEvaluation[];
  verification: VerificationInfo;
  missingMeasurements: string[];
}

export interface FootwearUnavailable {
  available: false;
  productId: string;
  reason: string;
  needs: string[];
  verification: VerificationInfo;
}

export type FootwearResult = FootwearRecommendation | FootwearUnavailable;

function shoeVerification(shoe: UShoe): VerificationInfo {
  return {
    status: shoe.verificationStatus,
    label: VERIFICATION_LABELS[shoe.verificationStatus],
    source: shoe.measurementSource,
    lastVerifiedAt: shoe.lastVerifiedAt,
    lastCheckedAt: shoe.lastCheckedAt,
  };
}

const LENGTH_SIGMA_MM = 5;

export function recommendShoe(
  member: Pick<Member, "foot" | "segment" | "name">,
  shoe: UShoe,
  overrides: { fit?: ShoeFit } = {},
): FootwearResult {
  const verification = shoeVerification(shoe);
  const footMm = member.foot.lengthMm;
  if (footMm === undefined) {
    return { available: false, productId: shoe.id, reason: NOT_ENOUGH_INFO, needs: ["Foot length"], verification };
  }
  if (shoe.sizes.length === 0) {
    return { available: false, productId: shoe.id, reason: "No shoe measurements are available for this product. FITVERSE will not guess a size.", needs: [], verification };
  }

  const kind = lastKindFor(shoe.segment);
  const fit = overrides.fit ?? member.foot.shoeFit;
  const target = targetInsideLengthMm(footMm, fit, shoe.shoeType, kind);
  const widthMm = member.foot.widthMm;

  const evaluations = shoe.sizes.map((size) => {
    const diff = round1(size.insideLengthMm - target);
    let lengthScore = 100 * Math.exp(-0.5 * Math.pow(diff / LENGTH_SIGMA_MM, 2));
    if (size.insideLengthMm < footMm + 5) lengthScore *= 0.4; // too short for the foot itself
    let score = lengthScore;
    if (widthMm !== undefined && size.insideWidthMm !== undefined) {
      const wd = size.insideWidthMm - widthMm;
      const widthScore = wd < 2 ? Math.max(0, 100 - (2 - wd) * 18) : wd <= 12 ? 100 : Math.max(55, 100 - (wd - 12) * 6);
      score = lengthScore * 0.8 + widthScore * 0.2;
    }
    return {
      uk: size.uk,
      label: kind === "kids" ? kidsLabel(size.uk) : fmt(size.uk),
      insideLengthMm: size.insideLengthMm,
      differenceMm: diff,
      score: round1(score),
    } satisfies ShoeEvaluation;
  });

  const ranked = [...evaluations].sort((a, b) => b.score - a.score || a.uk - b.uk);
  const best = ranked[0];
  const alt = ranked[1] ?? null;
  const bestSize = shoe.sizes.find((s) => s.uk === best.uk);
  if (!bestSize) {
    return { available: false, productId: shoe.id, reason: "FITVERSE could not evaluate this shoe chart.", needs: [], verification };
  }

  const toeRoom = round1(bestSize.insideLengthMm - footMm);
  let widthStatus: WidthStatus = "unknown";
  let widthDiff: number | null = null;
  if (widthMm !== undefined && bestSize.insideWidthMm !== undefined) {
    widthDiff = round1(bestSize.insideWidthMm - widthMm);
    widthStatus = widthDiff < 2 ? "tight" : widthDiff > 12 ? "wide" : "fits";
  }

  const fitScore = Math.max(1, Math.min(99, Math.round(best.score)));
  const set = sizeSetFromUk(best.uk, kind);
  const altSet = alt ? sizeSetFromUk(alt.uk, kind) : null;

  const parts: string[] = [
    `UK/India ${set.uk} is your closest match based on the available shoe measurements.`,
    `Your ${fit} fit target leaves about ${round1(target - footMm)} mm of toe room; this size leaves ${toeRoom} mm.`,
  ];
  if (kind === "kids") parts.push("Kids' sizes include a little extra growth room. Re-measure every few months.");
  if (widthStatus === "tight") parts.push("The shoe may feel narrow across the width of your foot; consider a wider style.");
  if (widthStatus === "wide") parts.push("The shoe is wider than your foot, so it may feel loose across the width.");
  if (widthStatus === "fits") parts.push("Width looks compatible with your foot width measurement.");
  if (widthStatus === "unknown") parts.push("Foot width was not compared. Add it for a width check (optional).");
  if (shoe.verificationStatus === "demo") parts.push("This uses sample demo shoe measurements, not an official brand chart.");
  if (shoe.verificationStatus === "pending") parts.push("These shoe measurements are pending verification, so the result is provisional.");

  return {
    available: true,
    productId: shoe.id,
    recommended: set,
    alternative: altSet,
    fitScore,
    compatibility: overallCompatibility(fitScore),
    targetInsideMm: target,
    insideLengthMm: bestSize.insideLengthMm,
    toeRoomMm: toeRoom,
    width: { status: widthStatus, differenceMm: widthDiff },
    headline: `UK/India ${set.uk} is your closest match based on the available shoe measurements.`,
    explanation: parts.join(" "),
    evaluations,
    verification,
    missingMeasurements: widthMm === undefined ? ["Foot width (optional)"] : [],
  };
}

export function rankShoes(member: Pick<Member, "foot" | "segment" | "name">, shoes: UShoe[]): Array<{ shoe: UShoe; result: FootwearResult }> {
  return shoes
    .map((shoe) => ({ shoe, result: recommendShoe(member, shoe) }))
    .sort((a, b) => (b.result.available ? b.result.fitScore : -1) - (a.result.available ? a.result.fitScore : -1));
}

/** Generic reference size from the foot alone (no brand chart involved). */
export function genericShoeSize(member: Pick<Member, "foot" | "segment">, type: ShoeType): { set: ShoeSizeSet; targetMm: number } | null {
  if (member.foot.lengthMm === undefined) return null;
  const kind = lastKindFor(member.segment);
  const targetMm = targetInsideLengthMm(member.foot.lengthMm, member.foot.shoeFit, type, kind);
  // Pick the size whose generic inside length (foot length + regular allowance) is closest to the target.
  const baseAllow = SHOE_FIT_ALLOWANCE_MM.regular + TYPE_ALLOWANCE_MM[type] + (kind === "kids" ? KIDS_GROWTH_ROOM_MM : 0);
  const ukNeeded = ukForFootMm(targetMm - baseAllow, kind);
  return { set: sizeSetFromUk(ukNeeded, kind), targetMm };
}

export function shoeTypeLabel(type: ShoeType): string {
  return SHOE_TYPE_LABELS[type];
}
