import {
  AGE_GROUPS,
  FIT_PREFS,
  RELATIONS,
  SEGMENTS,
  SHOE_FITS,
  SHOPPING_FOCUS,
  type AgeGroup,
  type Measurements,
  type MeasurementKey,
  type Member,
  type Segment,
  type ShoppingFocus,
} from "./types";
import { fromCm, fromKg, lengthUnitLabel, weightUnitLabel } from "./units";
import type { UnitSystem } from "./types";

export interface FieldDef {
  key: MeasurementKey;
  label: string;
  /** How to measure, in one friendly sentence. */
  help: string;
  kind: "length" | "weight";
  min: number;
  max: number;
  required: boolean;
}

type Limits = Record<MeasurementKey, [number, number]>;

const ADULT_LIMITS: Record<Exclude<Segment, "kids">, Limits> = {
  men: {
    heightCm: [140, 220], weightKg: [35, 250], chestCm: [70, 160], underbustCm: [55, 140], waistCm: [55, 160],
    hipCm: [70, 170], shoulderCm: [35, 65], sleeveCm: [45, 95], inseamCm: [60, 100],
  },
  women: {
    heightCm: [135, 210], weightKg: [30, 250], chestCm: [68, 150], underbustCm: [55, 130], waistCm: [50, 150],
    hipCm: [70, 170], shoulderCm: [30, 55], sleeveCm: [45, 85], inseamCm: [55, 95],
  },
  unisex: {
    heightCm: [135, 220], weightKg: [30, 250], chestCm: [68, 160], underbustCm: [55, 140], waistCm: [50, 160],
    hipCm: [68, 170], shoulderCm: [30, 65], sleeveCm: [45, 95], inseamCm: [55, 100],
  },
};

const KIDS_LIMITS: Limits = {
  heightCm: [45, 200], weightKg: [2, 120], chestCm: [36, 110], underbustCm: [30, 100], waistCm: [34, 100],
  hipCm: [36, 110], shoulderCm: [16, 52], sleeveCm: [18, 80], inseamCm: [15, 95],
};

export function limitsFor(segment: Segment): Limits {
  return segment === "kids" ? KIDS_LIMITS : ADULT_LIMITS[segment];
}

/** Typical height spans per age group, used only for a soft "double-check" hint. Never changes a value. */
export const AGE_HEIGHT_HINT: Record<AgeGroup, [number, number]> = {
  "0-2": [45, 105],
  "3-5": [85, 130],
  "6-8": [100, 150],
  "9-12": [120, 175],
  "13-15": [135, 195],
  "16-17": [145, 205],
};

function bustLabel(segment: Segment): string {
  return segment === "women" ? "Bust" : "Chest";
}

const HELP: Record<MeasurementKey, string> = {
  heightCm: "Stand straight against a wall, feet together, and measure from the floor to the top of the head.",
  weightKg: "Optional. Used for your records only, never to estimate other measurements.",
  chestCm: "Wrap the tape around the fullest part of the chest, under the arms, keeping it level.",
  underbustCm: "Optional. Wrap the tape snugly just below the bust.",
  waistCm: "Measure around the natural waist, the narrowest part of the torso, above the belly button.",
  hipCm: "Measure around the fullest part of the hips and seat, feet together.",
  shoulderCm: "Measure straight across the back from one shoulder edge to the other.",
  sleeveCm: "From the shoulder edge, along a slightly bent arm, to the wrist bone.",
  inseamCm: "From the crotch down the inside of the leg to the ankle bone.",
};

const LABELS: Record<MeasurementKey, string> = {
  heightCm: "Height",
  weightKg: "Weight",
  chestCm: "Chest",
  underbustCm: "Underbust",
  waistCm: "Waist",
  hipCm: "Hip",
  shoulderCm: "Shoulder",
  sleeveCm: "Sleeve length",
  inseamCm: "Inseam",
};

export function measurementLabel(key: MeasurementKey, segment: Segment): string {
  return key === "chestCm" ? bustLabel(segment) : LABELS[key];
}

const FIELD_ORDER: MeasurementKey[] = [
  "heightCm", "chestCm", "underbustCm", "waistCm", "hipCm", "shoulderCm", "sleeveCm", "inseamCm", "weightKg",
];

/** Keys that must be present before a recommendation can be reliable for the chosen focus. */
export function requiredKeys(segment: Segment, shoppingFor: ShoppingFocus[]): MeasurementKey[] {
  const keys = new Set<MeasurementKey>();
  const clothing = shoppingFor.filter((f) => f !== "footwear");
  if (clothing.length > 0) keys.add("heightCm");
  if (clothing.includes("tops") || clothing.includes("dresses")) keys.add("chestCm");
  if (clothing.includes("bottoms") || clothing.includes("dresses")) keys.add("waistCm");
  void segment;
  return FIELD_ORDER.filter((k) => keys.has(k));
}

/** Progressive form: only the fields relevant to what the person wants to shop for. */
export function fieldsFor(segment: Segment, shoppingFor: ShoppingFocus[]): FieldDef[] {
  const limits = limitsFor(segment);
  const required = new Set(requiredKeys(segment, shoppingFor));
  const keys = new Set<MeasurementKey>();
  const clothing = shoppingFor.filter((f) => f !== "footwear");

  if (clothing.length > 0) keys.add("heightCm");
  if (clothing.includes("tops")) {
    keys.add("chestCm");
    keys.add("shoulderCm");
    keys.add("sleeveCm");
  }
  if (clothing.includes("bottoms")) {
    keys.add("waistCm");
    keys.add("hipCm");
    keys.add("inseamCm");
  }
  if (clothing.includes("dresses")) {
    keys.add("chestCm");
    keys.add("waistCm");
    keys.add("hipCm");
    if (segment === "women") keys.add("underbustCm");
  }
  if (clothing.length > 0) keys.add("weightKg");

  return FIELD_ORDER.filter((k) => keys.has(k)).map((key) => ({
    key,
    label: measurementLabel(key, segment),
    help: key === "chestCm" && segment === "women" ? "Wrap the tape around the fullest part of the bust, keeping it level." : HELP[key],
    kind: key === "weightKg" ? "weight" : "length",
    min: limits[key][0],
    max: limits[key][1],
    required: required.has(key),
  }));
}

export function formatRange(def: FieldDef, unit: UnitSystem): string {
  if (def.kind === "weight") return `${fromKg(def.min, unit)}–${fromKg(def.max, unit)} ${weightUnitLabel(unit)}`;
  return `${fromCm(def.min, unit)}–${fromCm(def.max, unit)} ${lengthUnitLabel(unit)}`;
}

export interface ValidationResult {
  ok: boolean;
  errors: Partial<Record<MeasurementKey | "name" | "ageGroup" | "foot", string>>;
  warnings: string[];
}

export const FOOT_LENGTH_LIMITS_MM: Record<"adult" | "kids", [number, number]> = {
  adult: [190, 340],
  kids: [70, 300],
};
export const FOOT_WIDTH_LIMITS_MM: [number, number] = [50, 150];

export function validateMeasurements(
  segment: Segment,
  measurements: Measurements,
  shoppingFor: ShoppingFocus[],
  options: { ageGroup?: AgeGroup; footLengthMm?: number; footWidthMm?: number } = {},
): ValidationResult {
  const errors: ValidationResult["errors"] = {};
  const warnings: string[] = [];
  const limits = limitsFor(segment);

  for (const key of FIELD_ORDER) {
    const value = measurements[key];
    if (value === undefined) continue;
    if (typeof value !== "number" || !Number.isFinite(value)) {
      errors[key] = `${measurementLabel(key, segment)} must be a number.`;
      continue;
    }
    const [min, max] = limits[key];
    if (value < min || value > max) {
      errors[key] = `${measurementLabel(key, segment)} looks unusual. Enter a value between ${min} and ${max}${key === "weightKg" ? " kg" : " cm"}.`;
    }
  }

  for (const key of requiredKeys(segment, shoppingFor)) {
    if (measurements[key] === undefined && !errors[key]) {
      errors[key] = `Add your ${measurementLabel(key, segment).toLowerCase()} to continue.`;
    }
  }

  const { chestCm, waistCm, hipCm, underbustCm, heightCm, shoulderCm } = measurements;
  if (chestCm !== undefined && underbustCm !== undefined && underbustCm > chestCm + 1 && !errors.underbustCm) {
    errors.underbustCm = "Underbust is usually smaller than bust. Please re-check.";
  }
  if (chestCm !== undefined && waistCm !== undefined && Math.abs(chestCm - waistCm) > 70) {
    warnings.push("Chest and waist are very far apart. Please double-check both.");
  }
  if (hipCm !== undefined && waistCm !== undefined && hipCm < waistCm - 25) {
    warnings.push("Hip is much smaller than waist. Please double-check both.");
  }
  if (shoulderCm !== undefined && heightCm !== undefined && shoulderCm > heightCm * 0.4) {
    warnings.push("Shoulder width looks very large for this height. Please re-check.");
  }

  if (segment === "kids") {
    if (!options.ageGroup) errors.ageGroup = "Choose an age group.";
    else if (heightCm !== undefined && !errors.heightCm) {
      const [lo, hi] = AGE_HEIGHT_HINT[options.ageGroup];
      if (heightCm < lo || heightCm > hi) {
        warnings.push("This height is outside the usual range for the chosen age group. Your measurements are kept exactly as entered; double-check them.");
      }
    }
  }

  if (options.footLengthMm !== undefined) {
    const [lo, hi] = FOOT_LENGTH_LIMITS_MM[segment === "kids" ? "kids" : "adult"];
    if (!Number.isFinite(options.footLengthMm) || options.footLengthMm < lo || options.footLengthMm > hi) {
      errors.foot = `Foot length should be between ${lo / 10} and ${hi / 10} cm.`;
    }
  }
  if (options.footWidthMm !== undefined) {
    const [lo, hi] = FOOT_WIDTH_LIMITS_MM;
    if (!Number.isFinite(options.footWidthMm) || options.footWidthMm < lo || options.footWidthMm > hi) {
      errors.foot = `Foot width should be between ${lo / 10} and ${hi / 10} cm.`;
    }
  }
  if (shoppingFor.includes("footwear") && options.footLengthMm === undefined && !errors.foot) {
    errors.foot = "Add your foot length for footwear recommendations.";
  }

  return { ok: Object.keys(errors).length === 0, errors, warnings };
}

export function isSegment(value: unknown): value is Segment {
  return typeof value === "string" && (SEGMENTS as readonly string[]).includes(value);
}

/** Percent of the measurement fields relevant to a profile that are filled in. */
export function completeness(member: Member): number {
  const fields = fieldsFor(member.segment, member.shoppingFor.filter((f) => f !== "footwear").length ? member.shoppingFor : ["tops"]);
  const clothing = member.shoppingFor.some((f) => f !== "footwear");
  const total = (clothing ? fields.length : 0) + (member.shoppingFor.includes("footwear") ? 1 : 0);
  if (total === 0) return 0;
  const filled =
    (clothing ? fields.filter((f) => member.measurements[f.key] !== undefined).length : 0) +
    (member.shoppingFor.includes("footwear") && member.foot.lengthMm !== undefined ? 1 : 0);
  return Math.round((filled / total) * 100);
}

/** Runtime validation used when loading stored data or reading API bodies. */
export function sanitizeMember(raw: unknown): Member | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Record<string, unknown>;
  if (typeof c.id !== "string" || c.id.length === 0 || c.id.length > 80) return null;
  if (!isSegment(c.segment)) return null;
  const name = typeof c.name === "string" ? c.name.trim().slice(0, 40) : "";
  if (!name) return null;
  const relation = (RELATIONS as readonly string[]).includes(c.relation as string) ? (c.relation as Member["relation"]) : "other";
  const fit = (FIT_PREFS as readonly string[]).includes(c.fitPreference as string) ? (c.fitPreference as Member["fitPreference"]) : "regular";
  const ageGroup = (AGE_GROUPS as readonly string[]).includes(c.ageGroup as string) ? (c.ageGroup as AgeGroup) : undefined;
  const unit: UnitSystem = c.unit === "in" ? "in" : "cm";
  const m = (c.measurements && typeof c.measurements === "object" ? c.measurements : {}) as Record<string, unknown>;
  const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
  const measurements: Measurements = {
    heightCm: num(m.heightCm), weightKg: num(m.weightKg), chestCm: num(m.chestCm), underbustCm: num(m.underbustCm),
    waistCm: num(m.waistCm), hipCm: num(m.hipCm), shoulderCm: num(m.shoulderCm), sleeveCm: num(m.sleeveCm), inseamCm: num(m.inseamCm),
  };
  (Object.keys(measurements) as MeasurementKey[]).forEach((k) => {
    if (measurements[k] === undefined) delete measurements[k];
  });
  const shoppingFor = Array.isArray(c.shoppingFor)
    ? (c.shoppingFor.filter((f): f is ShoppingFocus => (SHOPPING_FOCUS as readonly string[]).includes(f as string)) as ShoppingFocus[])
    : [];
  const foot = (c.foot && typeof c.foot === "object" ? c.foot : {}) as Record<string, unknown>;
  const now = new Date().toISOString();
  return {
    id: c.id,
    name,
    relation,
    segment: c.segment,
    ageGroup: c.segment === "kids" ? ageGroup : undefined,
    unit,
    measurements,
    fitPreference: fit,
    shoppingFor: shoppingFor.length ? Array.from(new Set(shoppingFor)) : ["tops"],
    foot: {
      lengthMm: num(foot.lengthMm),
      widthMm: num(foot.widthMm),
      shoeFit: (SHOE_FITS as readonly string[]).includes(foot.shoeFit as string) ? (foot.shoeFit as Member["foot"]["shoeFit"]) : "regular",
    },
    isDemo: c.isDemo === true ? true : undefined,
    createdAt: typeof c.createdAt === "string" ? c.createdAt : now,
    updatedAt: typeof c.updatedAt === "string" ? c.updatedAt : now,
  };
}
