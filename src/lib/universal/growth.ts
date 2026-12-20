import type { GrowthRecord, Measurements, Member } from "./types";
import { round1 } from "./units";

/**
 * KIDS GROWTH TRACKER
 * -------------------
 * Records what a parent measured and when. It describes recorded growth only.
 * It never predicts future measurements and never changes a Fit Passport by
 * itself. Applying a record to the passport is an explicit user action.
 */

export interface GrowthPoint {
  record: GrowthRecord;
  heightDeltaCm: number | null;
  footDeltaMm: number | null;
  daysSincePrevious: number | null;
}

export interface GrowthSummary {
  points: GrowthPoint[];
  recordCount: number;
  firstDate: string | null;
  lastDate: string | null;
  totalHeightChangeCm: number | null;
  heightPerMonthCm: number | null;
  footPerMonthMm: number | null;
}

export function sortRecords(records: GrowthRecord[]): GrowthRecord[] {
  return [...records].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

function daysBetween(a: string, b: string): number {
  const ms = new Date(b + "T00:00:00Z").getTime() - new Date(a + "T00:00:00Z").getTime();
  return Math.round(ms / 86_400_000);
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function summarizeGrowth(recordsRaw: GrowthRecord[]): GrowthSummary {
  const records = sortRecords(recordsRaw);
  const points: GrowthPoint[] = records.map((record, index) => {
    const prev = index > 0 ? records[index - 1] : null;
    const prevFoot = (() => {
      for (let i = index - 1; i >= 0; i -= 1) if (records[i].footLengthMm !== undefined) return records[i].footLengthMm;
      return undefined;
    })();
    return {
      record,
      heightDeltaCm: prev ? round1(record.heightCm - prev.heightCm) : null,
      footDeltaMm: record.footLengthMm !== undefined && prevFoot !== undefined ? round1(record.footLengthMm - prevFoot) : null,
      daysSincePrevious: prev ? daysBetween(prev.date, record.date) : null,
    };
  });

  const first = records[0];
  const last = records[records.length - 1];
  let heightPerMonth: number | null = null;
  let footPerMonth: number | null = null;
  let totalHeight: number | null = null;

  if (first && last && records.length >= 2) {
    const days = daysBetween(first.date, last.date);
    totalHeight = round1(last.heightCm - first.heightCm);
    if (days >= 14) heightPerMonth = round1(((last.heightCm - first.heightCm) / days) * 30.4);
    const withFoot = records.filter((r) => r.footLengthMm !== undefined);
    if (withFoot.length >= 2) {
      const f = withFoot[0];
      const l = withFoot[withFoot.length - 1];
      const fd = daysBetween(f.date, l.date);
      if (fd >= 14) footPerMonth = round1((((l.footLengthMm ?? 0) - (f.footLengthMm ?? 0)) / fd) * 30.4);
    }
  }

  return {
    points,
    recordCount: records.length,
    firstDate: first?.date ?? null,
    lastDate: last?.date ?? null,
    totalHeightChangeCm: totalHeight,
    heightPerMonthCm: heightPerMonth,
    footPerMonthMm: footPerMonth,
  };
}

/** Suggested interval for re-measuring, by age group. This is a guideline, not a prediction. */
export function remeasureIntervalMonths(ageGroup: Member["ageGroup"]): number {
  switch (ageGroup) {
    case "0-2":
      return 2;
    case "3-5":
      return 3;
    case "6-8":
    case "9-12":
      return 4;
    default:
      return 6;
  }
}

export interface PassportDrift {
  height: number | null;
  chest: number | null;
  waist: number | null;
  foot: number | null;
  changed: boolean;
}

const DRIFT_THRESHOLDS = { height: 2, chest: 1.5, waist: 1.5, foot: 4 };

/** How far the latest growth record has moved away from the saved passport (never applied automatically). */
export function passportDrift(member: Member, records: GrowthRecord[]): PassportDrift {
  const latest = sortRecords(records).slice(-1)[0];
  if (!latest) return { height: null, chest: null, waist: null, foot: null, changed: false };
  const m = member.measurements;
  const height = m.heightCm !== undefined ? round1(latest.heightCm - m.heightCm) : null;
  const chest = latest.chestCm !== undefined && m.chestCm !== undefined ? round1(latest.chestCm - m.chestCm) : null;
  const waist = latest.waistCm !== undefined && m.waistCm !== undefined ? round1(latest.waistCm - m.waistCm) : null;
  const foot = latest.footLengthMm !== undefined && member.foot.lengthMm !== undefined ? round1(latest.footLengthMm - member.foot.lengthMm) : null;
  const changed =
    (height !== null && Math.abs(height) >= DRIFT_THRESHOLDS.height) ||
    (chest !== null && Math.abs(chest) >= DRIFT_THRESHOLDS.chest) ||
    (waist !== null && Math.abs(waist) >= DRIFT_THRESHOLDS.waist) ||
    (foot !== null && Math.abs(foot) >= DRIFT_THRESHOLDS.foot);
  return { height, chest, waist, foot, changed };
}

/** Explicit user action: copy a growth record's values into the member's passport. */
export function applyRecordToMember(member: Member, record: GrowthRecord, now = new Date().toISOString()): Member {
  const measurements: Measurements = { ...member.measurements, heightCm: record.heightCm };
  if (record.weightKg !== undefined) measurements.weightKg = record.weightKg;
  if (record.chestCm !== undefined) measurements.chestCm = record.chestCm;
  if (record.waistCm !== undefined) measurements.waistCm = record.waistCm;
  return {
    ...member,
    measurements,
    foot: record.footLengthMm !== undefined ? { ...member.foot, lengthMm: record.footLengthMm } : member.foot,
    updatedAt: now,
  };
}

export function validateGrowthRecord(input: {
  date: string;
  heightCm?: number;
  weightKg?: number;
  chestCm?: number;
  waistCm?: number;
  footLengthMm?: number;
}): string | null {
  if (!isValidDate(input.date)) return "Choose a valid date.";
  const today = new Date().toISOString().slice(0, 10);
  if (input.date > today) return "The date cannot be in the future.";
  if (input.heightCm === undefined || !Number.isFinite(input.heightCm)) return "Add a height.";
  if (input.heightCm < 45 || input.heightCm > 210) return "Height should be between 45 and 210 cm.";
  if (input.weightKg !== undefined && (input.weightKg < 2 || input.weightKg > 150)) return "Weight should be between 2 and 150 kg.";
  if (input.chestCm !== undefined && (input.chestCm < 36 || input.chestCm > 120)) return "Chest should be between 36 and 120 cm.";
  if (input.waistCm !== undefined && (input.waistCm < 34 || input.waistCm > 110)) return "Waist should be between 34 and 110 cm.";
  if (input.footLengthMm !== undefined && (input.footLengthMm < 70 || input.footLengthMm > 300)) return "Foot length should be between 7 and 30 cm.";
  return null;
}
