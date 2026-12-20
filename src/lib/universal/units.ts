import type { UnitSystem } from "./types";

export const CM_PER_INCH = 2.54;
export const KG_PER_LB = 0.45359237;
export const MM_PER_INCH = 25.4;

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function toCm(value: number, unit: UnitSystem): number {
  return round1(unit === "cm" ? value : value * CM_PER_INCH);
}

export function fromCm(cm: number, unit: UnitSystem): number {
  return unit === "cm" ? round1(cm) : round1(cm / CM_PER_INCH);
}

export function toKg(value: number, unit: UnitSystem): number {
  return round1(unit === "cm" ? value : value * KG_PER_LB);
}

export function fromKg(kg: number, unit: UnitSystem): number {
  return unit === "cm" ? round1(kg) : round1(kg / KG_PER_LB);
}

export function lengthUnitLabel(unit: UnitSystem): string {
  return unit === "cm" ? "cm" : "in";
}

export function weightUnitLabel(unit: UnitSystem): string {
  return unit === "cm" ? "kg" : "lb";
}

export function formatLength(cm: number, unit: UnitSystem): string {
  return `${fromCm(cm, unit)} ${lengthUnitLabel(unit)}`;
}

export function formatWeight(kg: number, unit: UnitSystem): string {
  return `${fromKg(kg, unit)} ${weightUnitLabel(unit)}`;
}

export function formatFoot(mm: number, unit: UnitSystem): string {
  return unit === "cm" ? `${round1(mm / 10)} cm` : `${round1(mm / MM_PER_INCH)} in`;
}

export function footToMm(value: number, unit: UnitSystem): number {
  return Math.round(unit === "cm" ? value * 10 : value * MM_PER_INCH);
}

export function footFromMm(mm: number, unit: UnitSystem): number {
  return unit === "cm" ? round1(mm / 10) : round1(mm / MM_PER_INCH);
}

export function formatSignedCm(value: number): string {
  const rounded = round1(value);
  if (rounded === 0) return "0 cm";
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)} cm`;
}

/** Parses user text such as "90", "90.5" or "90,5". Returns undefined for blank, NaN for junk. */
export function parseNumberInput(text: string): number | undefined {
  const trimmed = text.trim().replace(",", ".");
  if (trimmed === "") return undefined;
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return Number.NaN;
  return Number(trimmed);
}
