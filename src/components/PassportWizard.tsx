"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  Info,
  LockKeyhole,
  Ruler,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useFitverse } from "@/components/providers/FitverseProvider";
import { MeasurementGlyph } from "@/components/ui/MeasurementGlyph";
import {
  FIT_DESCRIPTIONS,
  FIT_LABELS,
  fitProfileSchema,
  toCentimetres,
  toDisplayLength,
  toDisplayWeight,
  toKilograms,
  type FitProfileInput,
} from "@/lib/profile";
import {
  FIT_PREFERENCES,
  type CategoryFocus,
  type FitPreference,
  type FitProfile,
  type UnitSystem,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type FieldKey = "heightCm" | "weightKg" | "chestCm" | "shoulderCm" | "waistCm" | "hipCm" | "inseamCm";
type FormState = Record<FieldKey, string>;
type FieldErrors = Partial<Record<FieldKey | "form", string>>;

interface FieldConfig {
  label: string;
  min: number;
  max: number;
  kind: "length" | "weight";
  helper: string;
  exampleCm: number;
  optional?: boolean;
}

const FIELD_LIMITS: Record<FieldKey, FieldConfig> = {
  heightCm: {
    label: "Height",
    min: 120,
    max: 230,
    kind: "length",
    helper: "Stand straight, without shoes.",
    exampleCm: 170,
  },
  weightKg: {
    label: "Weight",
    min: 30,
    max: 250,
    kind: "weight",
    helper: "Stored for reference only. Never used to infer measurements or sizes.",
    exampleCm: 65,
  },
  chestCm: {
    label: "Chest",
    min: 60,
    max: 180,
    kind: "length",
    helper: "Around the fullest part of your chest, under your arms, tape level.",
    exampleCm: 92,
  },
  shoulderCm: {
    label: "Shoulder width",
    min: 30,
    max: 62,
    kind: "length",
    helper: "Straight across your back, from shoulder point to shoulder point.",
    exampleCm: 43,
  },
  waistCm: {
    label: "Waist",
    min: 50,
    max: 180,
    kind: "length",
    helper: "Around your natural waist, just above the hip bone. Do not pull the tape tight.",
    exampleCm: 76,
  },
  hipCm: {
    label: "Hip",
    min: 60,
    max: 200,
    kind: "length",
    helper: "Around the fullest part of your hips and seat, feet together.",
    exampleCm: 96,
    optional: true,
  },
  inseamCm: {
    label: "Inseam",
    min: 55,
    max: 105,
    kind: "length",
    helper: "Inside leg, from the crotch to the trouser hem you want.",
    exampleCm: 76,
    optional: true,
  },
};

const ALL_FIELDS: FieldKey[] = ["heightCm", "weightKg", "chestCm", "shoulderCm", "waistCm", "hipCm", "inseamCm"];
const STEP_ONE_FIELDS: FieldKey[] = ["heightCm", "weightKg"];
const EMPTY_FORM: FormState = {
  heightCm: "",
  weightKg: "",
  chestCm: "",
  shoulderCm: "",
  waistCm: "",
  hipCm: "",
  inseamCm: "",
};

const FOCUS_OPTIONS: Array<{ value: CategoryFocus; label: string; short: string; description: string }> = [
  { value: "tops", label: "Tops first", short: "Tops", description: "T-shirts, shirts and hoodies. No waist, hip or inseam needed." },
  { value: "bottoms", label: "Bottoms first", short: "Bottoms", description: "Jeans and trousers. Waist is required; hip and inseam help." },
  { value: "both", label: "Everything", short: "Tops + bottoms", description: "The full picture across all five garment categories." },
];

const STEP_META = [
  { number: "01", title: "Baseline", detail: "Height, weight and focus" },
  { number: "02", title: "Measurements", detail: "Only what is relevant" },
  { number: "03", title: "Fit preference", detail: "Slim to oversized" },
];

const FIT_EASE_BARS: Record<FitPreference, number[]> = {
  slim: [34, 46, 58],
  regular: [48, 66, 82],
  relaxed: [62, 80, 94],
  oversized: [78, 92, 100],
};

function formatDisplayValue(field: FieldKey, canonicalValue: number, unit: UnitSystem): string {
  const converted =
    FIELD_LIMITS[field].kind === "weight"
      ? toDisplayWeight(canonicalValue, unit)
      : toDisplayLength(canonicalValue, unit);
  return String(Math.round(converted * 100) / 100);
}

function formFromProfile(profile: FitProfile): FormState {
  const form: FormState = { ...EMPTY_FORM };
  const values: Record<FieldKey, number | undefined> = {
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    chestCm: profile.chestCm,
    shoulderCm: profile.shoulderCm,
    waistCm: profile.waistCm,
    hipCm: profile.hipCm,
    inseamCm: profile.inseamCm,
  };
  ALL_FIELDS.forEach((field) => {
    const value = values[field];
    form[field] = value !== undefined ? formatDisplayValue(field, value, "cm") : "";
  });
  return form;
}

function fieldSuffix(field: FieldKey, unit: UnitSystem): string {
  if (FIELD_LIMITS[field].kind === "weight") return unit === "cm" ? "kg" : "lbs";
  return unit === "cm" ? "cm" : "in";
}

function formatBound(field: FieldKey, canonicalBound: number, unit: UnitSystem): string {
  const converted =
    FIELD_LIMITS[field].kind === "weight"
      ? toDisplayWeight(canonicalBound, unit)
      : toDisplayLength(canonicalBound, unit);
  return String(Number(converted.toFixed(converted >= 100 ? 0 : 1)));
}

function placeholderFor(field: FieldKey, unit: UnitSystem): string {
  if (unit === "cm") return `e.g. ${FIELD_LIMITS[field].exampleCm}`;
  const converted =
    FIELD_LIMITS[field].kind === "weight"
      ? toDisplayWeight(FIELD_LIMITS[field].exampleCm, "in")
      : toDisplayLength(FIELD_LIMITS[field].exampleCm, "in");
  return `e.g. ${Number(converted.toFixed(1))}`;
}

function parseRawNumber(raw: string): number | undefined {
  const trimmed = raw.trim().replace(",", ".");
  if (!trimmed) return undefined;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : Number.NaN;
}

interface IssueLike {
  path: readonly PropertyKey[];
  code: string;
  message: string;
}

function mapErrors(
  issues: readonly IssueLike[],
  fields: FieldKey[],
  form: FormState,
  unit: UnitSystem,
): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "") as FieldKey;
    if (!fields.includes(key) || !(key in FIELD_LIMITS) || errors[key]) continue;
    const config = FIELD_LIMITS[key];
    if (issue.code === "too_small" || issue.code === "too_big") {
      errors[key] = `${config.label} must be between ${formatBound(key, config.min, unit)} and ${formatBound(key, config.max, unit)} ${fieldSuffix(key, unit)}.`;
    } else if (issue.code === "custom") {
      errors[key] = issue.message;
    } else if (!form[key].trim()) {
      errors[key] = `Add ${config.label.toLowerCase()}.`;
    } else {
      errors[key] = `${config.label} must be a number.`;
    }
  }
  return errors;
}

function MeasurementField({
  field,
  value,
  unit,
  error,
  onChange,
}: {
  field: FieldKey;
  value: string;
  unit: UnitSystem;
  error?: string;
  onChange: (field: FieldKey, value: string) => void;
}) {
  const config = FIELD_LIMITS[field];
  const errorId = `${field}-error`;

  return (
    <div>
      <div className="flex items-start gap-3">
        <MeasurementGlyph kind={field} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={field} className="text-sm font-semibold tracking-[-0.01em] text-foreground">
              {config.label}
            </label>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              {config.optional ? "Optional" : "Required"}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">{config.helper}</p>
        </div>
      </div>

      <div className="relative mt-3">
        <input
          id={field}
          name={field}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(event) => onChange(field, event.target.value)}
          placeholder={placeholderFor(field, unit)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "input-base pr-14",
            error && "border-red-400 focus:border-red-500 focus:ring-red-500/10",
          )}
        />
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-muted">
          {fieldSuffix(field, unit)}
        </span>
      </div>

      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600">
          <CircleAlert size={12} />
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function PassportWizard() {
  const router = useRouter();
  const { hydrated, activeProfile, isDemo, saveProfile } = useFitverse();

  const [step, setStep] = useState(1);
  const [unit, setUnit] = useState<UnitSystem>("cm");
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [categoryFocus, setCategoryFocus] = useState<CategoryFocus>("both");
  const [fitPreference, setFitPreference] = useState<FitPreference>("regular");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [prefilled, setPrefilled] = useState(false);
  const [wasDemoPrefill, setWasDemoPrefill] = useState(false);
  const initialized = useRef(false);

  useEffect(() => {
    if (!hydrated || initialized.current) return;
    initialized.current = true;
    if (activeProfile) {
      setForm(formFromProfile(activeProfile));
      setCategoryFocus(activeProfile.categoryFocus);
      setFitPreference(activeProfile.fitPreference);
      setPrefilled(true);
      setWasDemoPrefill(Boolean(activeProfile.isSample));
    }
  }, [hydrated, activeProfile]);

  const stepTwoFields = useMemo<FieldKey[]>(() => {
    const fields: FieldKey[] = [];
    if (categoryFocus === "tops" || categoryFocus === "both") fields.push("chestCm", "shoulderCm");
    if (categoryFocus === "bottoms" || categoryFocus === "both") fields.push("waistCm", "hipCm", "inseamCm");
    return fields;
  }, [categoryFocus]);

  const showTops = categoryFocus === "tops" || categoryFocus === "both";
  const showBottoms = categoryFocus === "bottoms" || categoryFocus === "both";
  const isEditing = prefilled && !wasDemoPrefill;

  const buildPayload = () => {
    const readLength = (field: FieldKey): number | undefined => {
      const parsed = parseRawNumber(form[field]);
      return parsed === undefined ? undefined : toCentimetres(parsed, unit);
    };
    const parsedWeight = parseRawNumber(form.weightKg);
    return {
      heightCm: readLength("heightCm"),
      weightKg: parsedWeight === undefined ? undefined : toKilograms(parsedWeight, unit),
      chestCm: readLength("chestCm"),
      shoulderCm: readLength("shoulderCm"),
      waistCm: readLength("waistCm"),
      hipCm: readLength("hipCm"),
      inseamCm: readLength("inseamCm"),
      fitPreference,
      categoryFocus,
    };
  };

  const validateFields = (
    fields: FieldKey[],
  ): { ok: true; data?: FitProfileInput } | { ok: false; errors: FieldErrors } => {
    const parsed = fitProfileSchema.safeParse(buildPayload());
    const issues = parsed.success ? [] : parsed.error.issues;
    const mapped = mapErrors(issues, fields, form, unit);
    const relevant: FieldErrors = {};
    fields.forEach((field) => {
      if (mapped[field]) relevant[field] = mapped[field];
    });
    if (Object.keys(relevant).length > 0) return { ok: false, errors: relevant };
    if (fields.length === ALL_FIELDS.length) {
      if (!parsed.success) {
        return { ok: false, errors: { form: "Check your measurements and try again." } };
      }
      return { ok: true, data: parsed.data };
    }
    return { ok: true };
  };

  const handleFieldChange = (field: FieldKey, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field] && !current.form) return current;
      const next = { ...current };
      delete next[field];
      delete next.form;
      return next;
    });
  };

  const handleUnitChange = (nextUnit: UnitSystem) => {
    if (nextUnit === unit) return;
    setForm((current) => {
      const converted: FormState = { ...current };
      ALL_FIELDS.forEach((field) => {
        const parsed = parseRawNumber(current[field]);
        if (parsed === undefined || Number.isNaN(parsed)) return;
        const canonical =
          FIELD_LIMITS[field].kind === "weight" ? toKilograms(parsed, unit) : toCentimetres(parsed, unit);
        const display =
          FIELD_LIMITS[field].kind === "weight" ? toDisplayWeight(canonical, nextUnit) : toDisplayLength(canonical, nextUnit);
        converted[field] = String(Math.round(display * 100) / 100);
      });
      return converted;
    });
    setUnit(nextUnit);
    setErrors({});
  };

  const handleContinue = () => {
    if (step === 1) {
      const check = validateFields(STEP_ONE_FIELDS);
      if (!check.ok) {
        setErrors(check.errors);
        return;
      }
      setErrors({});
      setStep(2);
      return;
    }

    if (step === 2) {
      const check = validateFields(stepTwoFields);
      if (!check.ok) {
        setErrors(check.errors);
        return;
      }
      setErrors({});
      setStep(3);
      return;
    }

    const result = validateFields(ALL_FIELDS);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!result.data) {
      setErrors({ form: "Check your measurements and try again." });
      return;
    }
    saveProfile(result.data);
    router.push("/dashboard");
  };

  const handleBack = () => {
    setErrors({});
    setStep((current) => Math.max(1, current - 1));
  };

  if (!hydrated) {
    return (
      <section className="section-shell pb-24 pt-32 lg:pt-36">
        <div className="h-[520px] animate-pulse rounded-[32px] border border-border bg-white/60" />
      </section>
    );
  }

  return (
    <section className="relative isolate overflow-hidden pb-20 pt-28 sm:pt-32 lg:pb-28 lg:pt-36">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="soft-grid absolute inset-0 opacity-45 [mask-image:linear-gradient(to_bottom,black,transparent_65%)]" />
        <div className="absolute -right-32 top-16 h-[420px] w-[420px] rounded-full bg-accent-soft/70 blur-[120px]" />
      </div>

      <div className="section-shell">
        <div className="mb-6 flex items-center justify-between gap-4 text-[11px] text-muted">
          <span className="label-xs">Fit Passport</span>
          <span className="hidden sm:block">Measurements stay in this browser</span>
        </div>

        <div className="grid gap-5 lg:grid-cols-12 lg:items-start lg:gap-7">
          <aside className="lg:sticky lg:top-28 lg:col-span-4">
            <div className="relative isolate flex flex-col overflow-hidden rounded-[32px] bg-ink p-6 text-white sm:p-8 lg:min-h-[660px] lg:p-9">
              <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/50 blur-[90px]" />
                <div className="absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[#7960ff]/25 blur-[90px]" />
                <div className="dot-grid absolute inset-0 opacity-[0.1]" />
              </div>

              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/50">
                {isEditing ? "Edit your passport" : "Your Fit Passport"}
              </p>
              <h1 className="mt-5 text-[clamp(2.8rem,5.2vw,4.7rem)] font-black leading-[0.9] tracking-[-0.055em] text-white">
                One body.
                <br />
                <span className="font-editorial font-normal text-accent-soft">Every brand.</span>
              </h1>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/60">
                A few honest measurements and one fit preference. That is all FITVERSE needs to translate your shape across brands.
              </p>

              <ol className="mt-9 space-y-0">
                {STEP_META.map((item, index) => {
                  const itemStep = index + 1;
                  const active = step === itemStep;
                  const done = step > itemStep;
                  return (
                    <li key={item.number} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <span
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold tabular-nums transition-all duration-300",
                            active
                              ? "border-accent bg-accent text-white"
                              : done
                                ? "border-white/25 bg-white/15 text-white"
                                : "border-white/10 bg-white/[0.04] text-white/35",
                          )}
                        >
                          {done ? <Check size={13} strokeWidth={2.4} /> : item.number}
                        </span>
                        {index < STEP_META.length - 1 ? (
                          <span className={cn("my-1.5 h-9 w-px", done ? "bg-white/30" : "bg-white/10")} />
                        ) : null}
                      </div>
                      <div className="pt-1">
                        <p className={cn("text-sm font-semibold transition-colors", active ? "text-white" : done ? "text-white/75" : "text-white/40")}>
                          {item.title}
                        </p>
                        <p className={cn("mt-1 text-[11px]", active ? "text-white/55" : "text-white/30")}>{item.detail}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-auto hidden rounded-[20px] border border-white/10 bg-white/[0.05] p-4 lg:block">
                <div className="flex items-center gap-2.5">
                  <LockKeyhole size={15} className="text-accent-soft" />
                  <p className="text-xs font-semibold text-white/90">Private by default</p>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-white/50">
                  In this local demo your passport is stored only in this browser. No account, no public profile, no body data sent to a server. You can export or delete it at any time.
                </p>
              </div>
            </div>
          </aside>

          <div className="lg:col-span-8">
            <div className="card p-5 sm:p-8 lg:p-10">
              <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="label-xs">
                    Step {step} of 3
                  </p>
                  <div className="mt-2 flex gap-1.5" aria-hidden="true">
                    {[1, 2, 3].map((item) => (
                      <span
                        key={item}
                        className={cn(
                          "h-1 w-12 rounded-full transition-all duration-500 sm:w-16",
                          item <= step ? "bg-accent" : "bg-secondary",
                        )}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {wasDemoPrefill ? (
                    <span className="chip-accent text-[10px]">
                      <Sparkles size={11} />
                      Demo values
                    </span>
                  ) : null}
                  {isEditing ? (
                    <span className="chip text-[10px]">
                      <Check size={11} />
                      Saved passport
                    </span>
                  ) : null}
                  <div
                    role="group"
                    aria-label="Measurement units"
                    className="flex rounded-full border border-black/10 bg-background p-1"
                  >
                    {(["cm", "in"] as UnitSystem[]).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => handleUnitChange(option)}
                        aria-pressed={unit === option}
                        title={option === "cm" ? "Centimetres and kilograms" : "Inches and pounds"}
                        className={cn(
                          "rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] transition-all duration-300",
                          unit === option ? "bg-foreground text-background" : "text-muted hover:text-foreground",
                        )}
                      >
                        {option === "cm" ? "cm" : "inches"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {wasDemoPrefill ? (
                <div className="mt-6 flex items-start gap-3 rounded-[18px] border border-accent/20 bg-accent-soft/60 p-4 text-xs leading-relaxed text-accent-strong">
                  <Sparkles size={15} className="mt-0.5 shrink-0" />
                  <p>
                    <span className="font-semibold">This is the sample demo profile, pre-filled.</span> Saving creates your own private passport in this browser and leaves demo mode. Nothing is shared with anyone.
                  </p>
                </div>
              ) : null}

              <div className="mt-7">
                {step === 1 ? (
                  <div className="animate-fade-up">
                    <h2 className="text-[clamp(1.9rem,3.6vw,2.7rem)] font-black leading-[0.98] tracking-[-0.045em] text-foreground">
                      {isEditing ? "Update your baseline." : "Start with the basics."}
                    </h2>
                    <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
                      Choose what you want to fit first. We will only ask for measurements that matter to that choice. You can add the rest later.
                    </p>

                    <fieldset className="mt-8">
                      <legend className="text-sm font-semibold tracking-[-0.01em] text-foreground">What do you want to fit?</legend>
                      <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                        {FOCUS_OPTIONS.map((option) => {
                          const selected = categoryFocus === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => {
                                setCategoryFocus(option.value);
                                setErrors({});
                              }}
                              aria-pressed={selected}
                              className={cn(
                                "relative rounded-[20px] border p-4 text-left transition-all duration-300",
                                selected
                                  ? "border-accent bg-accent-soft/55 shadow-[0_18px_40px_-30px_rgba(76,61,245,0.8)]"
                                  : "border-black/10 bg-white hover:border-black/25",
                              )}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">{option.label}</span>
                                <span
                                  className={cn(
                                    "flex h-5 w-5 items-center justify-center rounded-full border transition-colors",
                                    selected ? "border-accent bg-accent text-white" : "border-black/15",
                                  )}
                                >
                                  {selected ? <Check size={11} strokeWidth={2.6} /> : null}
                                </span>
                              </div>
                              <p className="mt-2 text-xs leading-relaxed text-muted">{option.description}</p>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    <div className="mt-8 grid gap-6 border-t border-border pt-7 sm:grid-cols-2">
                      <MeasurementField
                        field="heightCm"
                        value={form.heightCm}
                        unit={unit}
                        error={errors.heightCm}
                        onChange={handleFieldChange}
                      />
                      <MeasurementField
                        field="weightKg"
                        value={form.weightKg}
                        unit={unit}
                        error={errors.weightKg}
                        onChange={handleFieldChange}
                      />
                    </div>
                    <div className="mt-5 flex items-start gap-2.5 rounded-[16px] bg-background p-3.5 text-[11px] leading-relaxed text-muted">
                      <Info size={14} className="mt-0.5 shrink-0" />
                      <p>Weight is never used to estimate chest, waist or any other body measurement. FITVERSE only scores the measurements you give it.</p>
                    </div>
                  </div>
                ) : null}

                {step === 2 ? (
                  <div className="animate-fade-up">
                    <h2 className="text-[clamp(1.9rem,3.6vw,2.7rem)] font-black leading-[0.98] tracking-[-0.045em] text-foreground">
                      Measure once. Use it everywhere.
                    </h2>
                    <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
                      {showTops && showBottoms
                        ? "Here is everything your focus needs. Optional values make bottom recommendations stronger; blank optional fields are skipped, never guessed."
                        : showTops
                          ? "Only top measurements are shown for your focus. Waist, hip and inseam are skipped and never guessed."
                          : "Only bottom measurements are shown for your focus. Chest and shoulder are skipped and never guessed."}
                    </p>

                    <div className="mt-6 flex items-start gap-3 rounded-[18px] border border-border bg-background p-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-foreground">
                        <Ruler size={15} />
                      </span>
                      <p className="text-xs leading-relaxed text-muted">
                        <span className="font-semibold text-foreground">Measuring tip: </span>
                        Keep the tape snug, level and parallel to the floor. Measure over light clothing or underwear. If you are between two numbers, use the larger one.
                      </p>
                    </div>

                    <div className="mt-8 space-y-9">
                      {showTops ? (
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                            <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">Tops</h3>
                            <span className="label-xs">T-shirts · Shirts · Hoodies</span>
                          </div>
                          <div className="mt-6 grid gap-6 sm:grid-cols-2">
                            <MeasurementField field="chestCm" value={form.chestCm} unit={unit} error={errors.chestCm} onChange={handleFieldChange} />
                            <MeasurementField field="shoulderCm" value={form.shoulderCm} unit={unit} error={errors.shoulderCm} onChange={handleFieldChange} />
                          </div>
                          <p className="mt-4 text-[11px] leading-relaxed text-muted">
                            Top length is guided by your height and fit preference, so there is no extra torso-length field.
                          </p>
                        </div>
                      ) : null}

                      {showBottoms ? (
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                            <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">Bottoms</h3>
                            <span className="label-xs">Jeans · Trousers</span>
                          </div>
                          <div className="mt-6 grid gap-6 sm:grid-cols-2">
                            <MeasurementField field="waistCm" value={form.waistCm} unit={unit} error={errors.waistCm} onChange={handleFieldChange} />
                            <MeasurementField field="hipCm" value={form.hipCm} unit={unit} error={errors.hipCm} onChange={handleFieldChange} />
                            <MeasurementField field="inseamCm" value={form.inseamCm} unit={unit} error={errors.inseamCm} onChange={handleFieldChange} />
                          </div>
                          <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                            <Info size={13} className="mt-0.5 shrink-0" />
                            Without hip and inseam, a bottom recommendation uses waist only and reports lower confidence. It will say so.
                          </p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {step === 3 ? (
                  <div className="animate-fade-up">
                    <h2 className="text-[clamp(1.9rem,3.6vw,2.7rem)] font-black leading-[0.98] tracking-[-0.045em] text-foreground">
                      How should clothes sit on you?
                    </h2>
                    <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
                      Your fit preference sets the ease target. The same body can choose a closer or roomier cut without changing a single measurement.
                    </p>

                    <fieldset className="mt-8">
                      <legend className="sr-only">Preferred fit</legend>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {FIT_PREFERENCES.map((preference) => {
                          const selected = fitPreference === preference;
                          return (
                            <button
                              key={preference}
                              type="button"
                              onClick={() => setFitPreference(preference)}
                              aria-pressed={selected}
                              className={cn(
                                "rounded-[22px] border p-5 text-left transition-all duration-300",
                                selected
                                  ? "border-accent bg-accent-soft/55 shadow-[0_20px_50px_-34px_rgba(76,61,245,0.9)]"
                                  : "border-black/10 bg-white hover:border-black/25",
                              )}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                                  Fit preference
                                </span>
                                <span
                                  className={cn(
                                    "flex h-5 w-5 items-center justify-center rounded-full border transition-colors",
                                    selected ? "border-accent bg-accent text-white" : "border-black/15",
                                  )}
                                >
                                  {selected ? <Check size={11} strokeWidth={2.6} /> : null}
                                </span>
                              </div>
                              <p className="mt-6 text-[26px] font-bold leading-none tracking-[-0.04em] text-foreground">
                                {FIT_LABELS[preference]}
                              </p>
                              <p className="mt-2 min-h-[42px] text-sm leading-relaxed text-muted">{FIT_DESCRIPTIONS[preference]}</p>
                              <div className="mt-5 flex flex-col gap-1.5" aria-hidden="true">
                                {FIT_EASE_BARS[preference].map((width, index) => (
                                  <span key={index} className="h-1.5 rounded-full bg-black/[0.06]">
                                    <span
                                      className={cn("block h-full rounded-full transition-colors", selected ? "bg-accent" : "bg-foreground/30")}
                                      style={{ width: `${width}%` }}
                                    />
                                  </span>
                                ))}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    <div className="mt-8 rounded-[22px] border border-border bg-background p-5">
                      <p className="label-xs">What FITVERSE will remember</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="chip bg-white">{FOCUS_OPTIONS.find((item) => item.value === categoryFocus)?.label}</span>
                        <span className="chip bg-white">Height {form.heightCm || "—"} {fieldSuffix("heightCm", unit)}</span>
                        {showTops && form.chestCm ? <span className="chip bg-white">Chest {form.chestCm} {fieldSuffix("chestCm", unit)}</span> : null}
                        {showTops && form.shoulderCm ? <span className="chip bg-white">Shoulder {form.shoulderCm} {fieldSuffix("shoulderCm", unit)}</span> : null}
                        {showBottoms && form.waistCm ? <span className="chip bg-white">Waist {form.waistCm} {fieldSuffix("waistCm", unit)}</span> : null}
                        {showBottoms && form.hipCm ? <span className="chip bg-white">Hip {form.hipCm} {fieldSuffix("hipCm", unit)}</span> : null}
                        {showBottoms && form.inseamCm ? <span className="chip bg-white">Inseam {form.inseamCm} {fieldSuffix("inseamCm", unit)}</span> : null}
                        <span className="chip-accent">{FIT_LABELS[fitPreference]} fit</span>
                      </div>
                      <p className="mt-4 text-xs leading-relaxed text-muted">
                        You can edit these values or delete all local data from your dashboard at any time. Body measurements are never changed automatically by feedback.
                      </p>
                    </div>
                  </div>
                ) : null}

                {errors.form ? (
                  <p role="alert" className="mt-5 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                    <CircleAlert size={14} />
                    {errors.form}
                  </p>
                ) : null}
              </div>

              <div className="mt-9 flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
                {step > 1 ? (
                  <button type="button" onClick={handleBack} className="btn-secondary w-full sm:w-auto">
                    <ArrowLeft size={15} />
                    Back
                  </button>
                ) : (
                  <p className="hidden items-center gap-2 text-[11px] text-muted sm:flex">
                    <ShieldCheck size={14} className="text-accent" />
                    No account needed. Stored locally.
                  </p>
                )}

                <button type="button" onClick={handleContinue} className="btn-primary w-full sm:w-auto">
                  {step === 1 ? "Continue to measurements" : step === 2 ? "Continue to fit preference" : isEditing ? "Save changes" : "Save my Fit Passport"}
                  {step === 3 ? <Check size={15} /> : <ArrowRight size={15} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
