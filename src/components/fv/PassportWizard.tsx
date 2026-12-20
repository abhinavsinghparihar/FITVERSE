"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Baby, Check, CircleHelp, Footprints, Ruler, Shirt, User, UserRound, Users } from "lucide-react";
import { MeasurementGlyph, type MeasurementGlyphKind } from "@/components/ui/MeasurementGlyph";
import { productsFor, shoesFor } from "@/data/universal/catalog";
import { rankProducts } from "@/lib/universal/engine";
import { rankShoes } from "@/lib/universal/footwear";
import { fieldsFor, formatRange, sanitizeMember, validateMeasurements, FOOT_LENGTH_LIMITS_MM, type FieldDef } from "@/lib/universal/measurements";
import {
  AGE_GROUPS,
  AGE_GROUP_LABELS,
  FIT_PREFS,
  FIT_PREF_HELP,
  FIT_PREF_LABELS,
  RELATION_LABELS,
  RELATIONS,
  SEGMENTS,
  SEGMENT_LABELS,
  SHOE_FITS,
  SHOE_FIT_LABELS,
  SHOPPING_FOCUS_LABELS,
  focusForCategory,
  type AgeGroup,
  type FitPref,
  type Measurements,
  type MeasurementKey,
  type Member,
  type Relation,
  type Segment,
  type ShoeFit,
  type ShoppingFocus,
  type UnitSystem,
} from "@/lib/universal/types";
import { footFromMm, footToMm, fromCm, fromKg, lengthUnitLabel, parseNumberInput, toCm, toKg, weightUnitLabel } from "@/lib/universal/units";
import type { MemberInput } from "@/lib/universal/store";
import { cn } from "@/lib/utils";
import { useFamily } from "./FamilyProvider";
import { ProductTile, ShoeTile } from "./ProductTile";

const STEPS = ["Who", "Shop for", "Measure", "Fit", "Done"] as const;

const SEGMENT_ICON = { men: User, women: UserRound, kids: Baby, unisex: Users } as const;
const SEGMENT_BLURB: Record<Segment, string> = {
  men: "Shirts, tees, jeans and more",
  women: "Tops, dresses, jeans and more",
  kids: "Baby to 17 years",
  unisex: "Hoodies, joggers, tees",
};

const GLYPHS: Partial<Record<MeasurementKey, MeasurementGlyphKind>> = {
  heightCm: "heightCm", weightKg: "weightKg", chestCm: "chestCm", shoulderCm: "shoulderCm", waistCm: "waistCm", hipCm: "hipCm", inseamCm: "inseamCm",
};

function isSegment(v: string | null): v is Segment {
  return v !== null && (SEGMENTS as readonly string[]).includes(v);
}

export function PassportWizard() {
  const router = useRouter();
  const params = useSearchParams();
  const { hydrated, members, addMember, updateMember, isDemo, enterDemo, exitDemo } = useFamily();

  const forParam = params.get("for");
  const editId = params.get("member");
  const editing = useMemo(() => (editId ? members.find((m) => m.id === editId) ?? null : null), [editId, members]);

  const [step, setStep] = useState(0);
  const [name, setName] = useState("Me");
  const [relation, setRelation] = useState<Relation>("self");
  const [segment, setSegment] = useState<Segment | null>(isSegment(forParam) ? forParam : null);
  const [ageGroup, setAgeGroup] = useState<AgeGroup | undefined>(undefined);
  const [shopping, setShopping] = useState<ShoppingFocus[]>(["tops"]);
  const [unit, setUnit] = useState<UnitSystem>("cm");
  const [values, setValues] = useState<Partial<Record<MeasurementKey, string>>>({});
  const [footLength, setFootLength] = useState("");
  const [footWidth, setFootWidth] = useState("");
  const [fit, setFit] = useState<FitPref>("regular");
  const [shoeFit, setShoeFit] = useState<ShoeFit>("regular");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [warnings, setWarnings] = useState<string[]>([]);
  const [helpKey, setHelpKey] = useState<string | null>(null);
  const [saved, setSaved] = useState<Member | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  // Editing: load the existing profile once.
  useEffect(() => {
    if (!hydrated || !editing || loadedFor === editing.id) return;
    setLoadedFor(editing.id);
    setName(editing.name);
    setRelation(editing.relation);
    setSegment(editing.segment);
    setAgeGroup(editing.ageGroup);
    setShopping(editing.shoppingFor);
    setUnit(editing.unit);
    const next: Partial<Record<MeasurementKey, string>> = {};
    (Object.keys(editing.measurements) as MeasurementKey[]).forEach((key) => {
      const v = editing.measurements[key];
      if (v === undefined) return;
      next[key] = String(key === "weightKg" ? fromKg(v, editing.unit) : fromCm(v, editing.unit));
    });
    setValues(next);
    setFootLength(editing.foot.lengthMm !== undefined ? String(footFromMm(editing.foot.lengthMm, editing.unit)) : "");
    setFootWidth(editing.foot.widthMm !== undefined ? String(footFromMm(editing.foot.widthMm, editing.unit)) : "");
    setFit(editing.fitPreference);
    setShoeFit(editing.foot.shoeFit);
    setStep(2);
  }, [hydrated, editing, loadedFor]);

  const clothingFocus = shopping.some((s) => s !== "footwear");
  const fields = useMemo(() => (segment ? fieldsFor(segment, shopping) : []), [segment, shopping]);
  const wantsFoot = shopping.includes("footwear");

  function changeUnit(next: UnitSystem) {
    if (next === unit) return;
    const converted: Partial<Record<MeasurementKey, string>> = {};
    (Object.keys(values) as MeasurementKey[]).forEach((key) => {
      const n = parseNumberInput(values[key] ?? "");
      if (n === undefined || Number.isNaN(n)) {
        converted[key] = values[key];
        return;
      }
      converted[key] = String(key === "weightKg" ? fromKg(toKg(n, unit), next) : fromCm(toCm(n, unit), next));
    });
    const convFoot = (text: string) => {
      const n = parseNumberInput(text);
      return n === undefined || Number.isNaN(n) ? text : String(footFromMm(footToMm(n, unit), next));
    };
    setValues(converted);
    setFootLength(convFoot(footLength));
    setFootWidth(convFoot(footWidth));
    setUnit(next);
  }

  function parsed(): { measurements: Measurements; footLengthMm?: number; footWidthMm?: number; bad: Record<string, string> } {
    const measurements: Measurements = {};
    const bad: Record<string, string> = {};
    for (const f of fields) {
      const n = parseNumberInput(values[f.key] ?? "");
      if (n === undefined) continue;
      if (Number.isNaN(n)) {
        bad[f.key] = `${f.label} must be a number.`;
        continue;
      }
      measurements[f.key] = f.kind === "weight" ? toKg(n, unit) : toCm(n, unit);
    }
    let footLengthMm: number | undefined;
    let footWidthMm: number | undefined;
    if (wantsFoot) {
      const fl = parseNumberInput(footLength);
      const fw = parseNumberInput(footWidth);
      if (fl !== undefined) {
        if (Number.isNaN(fl)) bad.foot = "Foot length must be a number.";
        else footLengthMm = footToMm(fl, unit);
      }
      if (fw !== undefined) {
        if (Number.isNaN(fw)) bad.foot = "Foot width must be a number.";
        else footWidthMm = footToMm(fw, unit);
      }
    }
    return { measurements, footLengthMm, footWidthMm, bad };
  }

  function validateStep(target: number): boolean {
    if (target === 0) {
      const e: Record<string, string> = {};
      if (!name.trim()) e.name = "Add a name for this profile.";
      if (!segment) e.segment = "Choose who you are shopping for.";
      if (segment === "kids" && !ageGroup) e.ageGroup = "Choose an age group.";
      setErrors(e);
      return Object.keys(e).length === 0;
    }
    if (target === 2 && segment) {
      const p = parsed();
      const result = validateMeasurements(segment, p.measurements, shopping, { ageGroup, footLengthMm: p.footLengthMm, footWidthMm: p.footWidthMm });
      const e: Record<string, string> = { ...result.errors, ...p.bad } as Record<string, string>;
      setErrors(e);
      setWarnings(result.warnings);
      return Object.keys(e).length === 0;
    }
    setErrors({});
    return true;
  }

  function next() {
    if (!validateStep(step)) return;
    if (step === 2 && !clothingFocus) {
      setStep(3);
      return;
    }
    setStep((s) => Math.min(4, s + 1));
  }

  function back() {
    setErrors({});
    setStep((s) => Math.max(0, s - 1));
  }

  function buildInput(): MemberInput | null {
    if (!segment) return null;
    const p = parsed();
    return {
      name: name.trim(),
      relation,
      segment,
      ageGroup: segment === "kids" ? ageGroup : undefined,
      unit,
      measurements: p.measurements,
      fitPreference: fit,
      shoppingFor: shopping,
      foot: { lengthMm: p.footLengthMm, widthMm: p.footWidthMm, shoeFit },
    };
  }

  function finish() {
    const input = buildInput();
    if (!input) return;
    if (isDemo) exitDemo();
    let id: string | null = editing ? editing.id : null;
    if (editing) updateMember(editing.id, input);
    else id = addMember({ ...input, isDemo: undefined });
    if (editing === null && id === null) {
      setErrors({ name: "You have reached the maximum number of profiles. Delete one first." });
      setStep(0);
      return;
    }
    const preview = sanitizeMember({ ...input, id: id ?? "preview", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    setSaved(preview);
    setStep(4);
  }

  const heading = ["Who is this for?", "What do you want to shop for?", "Your measurements", "How do you like it to fit?", "Your Fit Passport is ready"][step];
  const availableFocus = (Object.keys(SHOPPING_FOCUS_LABELS) as ShoppingFocus[]).filter((f) => f !== "dresses" || segment === "women" || segment === "kids" || segment === null);

  return (
    <div className="pb-24 pt-28 sm:pt-32">
      <div className="section-shell max-w-3xl">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">{editing ? "Edit Fit Passport" : "Create Fit Passport"}</p>
          <Link href="/demo" className="text-xs font-medium text-muted underline-offset-4 hover:underline">Just exploring? Try the demo</Link>
        </div>

        <ol className="mt-5 flex gap-1.5" aria-label="Progress">
          {STEPS.map((label, i) => (
            <li key={label} className="flex-1">
              <div className={cn("h-1.5 rounded-full transition-colors", i <= step ? "bg-accent" : "bg-black/10")} />
              <p className={cn("mt-1.5 hidden text-[10px] font-semibold uppercase tracking-[0.14em] sm:block", i === step ? "text-foreground" : "text-muted")}>{label}</p>
            </li>
          ))}
        </ol>

        <h1 className="display mt-8 text-[clamp(2rem,5vw,3.4rem)]">{heading}</h1>

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.28 }} className="mt-7">
            {step === 0 ? (
              <div className="space-y-7">
                <div>
                  <label htmlFor="pname" className="label-xs">Profile name</label>
                  <input id="pname" className="input-base mt-2" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Me, Aarav, Mum…" />
                  {errors.name ? <p className="mt-1.5 text-sm text-rose-700">{errors.name}</p> : null}
                  <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Relationship">
                    {RELATIONS.map((r) => (
                      <button key={r} type="button" aria-pressed={relation === r} onClick={() => { setRelation(r); if (name === "Me" || Object.values(RELATION_LABELS).includes(name)) setName(r === "self" ? "Me" : RELATION_LABELS[r]); if (r === "child" && !segment) setSegment("kids"); }} className={cn("rounded-full border px-3.5 py-1.5 text-sm", relation === r ? "border-foreground bg-foreground text-background" : "border-border bg-white")}>
                        {RELATION_LABELS[r]}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="label-xs">Collection</p>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {SEGMENTS.map((s) => {
                      const Icon = SEGMENT_ICON[s];
                      const on = segment === s;
                      return (
                        <button key={s} type="button" aria-pressed={on} onClick={() => { setSegment(s); if (s !== "kids") setAgeGroup(undefined); if (s !== "women" && s !== "kids") setShopping((cur) => cur.filter((f) => f !== "dresses")); }} className={cn("card-flat flex flex-col items-start gap-3 p-4 text-left transition-all", on ? "border-accent ring-4 ring-accent/15" : "hover:border-foreground/30")}>
                          <span className={cn("flex h-10 w-10 items-center justify-center rounded-full", on ? "bg-accent text-white" : "bg-secondary")}><Icon size={18} /></span>
                          <span>
                            <span className="block text-lg font-black tracking-[-0.03em]">{SEGMENT_LABELS[s]}</span>
                            <span className="block text-xs text-muted">{SEGMENT_BLURB[s]}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {errors.segment ? <p className="mt-2 text-sm text-rose-700">{errors.segment}</p> : null}
                </div>
                {segment === "kids" ? (
                  <div>
                    <p className="label-xs">Age group</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {AGE_GROUPS.map((a) => (
                        <button key={a} type="button" aria-pressed={ageGroup === a} onClick={() => setAgeGroup(a)} className={cn("rounded-full border px-4 py-2 text-sm", ageGroup === a ? "border-foreground bg-foreground text-background" : "border-border bg-white")}>
                          {AGE_GROUP_LABELS[a]}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-muted">Age only helps pick the right size range. FITVERSE never calculates body measurements from age, height or weight.</p>
                    {errors.ageGroup ? <p className="mt-1.5 text-sm text-rose-700">{errors.ageGroup}</p> : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {step === 1 ? (
              <div>
                <p className="text-sm text-muted">Pick one or more. We will only ask for the measurements you need.</p>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {availableFocus.map((f) => {
                    const on = shopping.includes(f);
                    const Icon = f === "footwear" ? Footprints : f === "bottoms" ? Ruler : Shirt;
                    return (
                      <button key={f} type="button" aria-pressed={on} onClick={() => setShopping((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]))} className={cn("card-flat flex flex-col items-start gap-3 p-4 text-left", on ? "border-accent ring-4 ring-accent/15" : "hover:border-foreground/30")}>
                        <span className={cn("flex h-10 w-10 items-center justify-center rounded-full", on ? "bg-accent text-white" : "bg-secondary")}>{on ? <Check size={18} /> : <Icon size={18} />}</span>
                        <span className="text-lg font-black tracking-[-0.03em]">{SHOPPING_FOCUS_LABELS[f]}</span>
                      </button>
                    );
                  })}
                </div>
                {shopping.length === 0 ? <p className="mt-3 text-sm text-rose-700">Choose at least one.</p> : null}
              </div>
            ) : null}

            {step === 2 && segment ? (
              <div className="space-y-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted">Optional fields can be skipped. You can edit everything later.</p>
                  <div className="inline-flex rounded-full border border-border bg-white p-1" role="group" aria-label="Units">
                    {(["cm", "in"] as const).map((u) => (
                      <button key={u} type="button" aria-pressed={unit === u} onClick={() => changeUnit(u)} className={cn("rounded-full px-4 py-1.5 text-sm font-medium", unit === u ? "bg-foreground text-background" : "text-muted")}>
                        {u === "cm" ? "Centimetres" : "Inches"}
                      </button>
                    ))}
                  </div>
                </div>
                {clothingFocus ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {fields.map((f) => (
                      <FieldRow key={f.key} def={f} unit={unit} value={values[f.key] ?? ""} error={errors[f.key]} helpOpen={helpKey === f.key} onHelp={() => setHelpKey(helpKey === f.key ? null : f.key)} onChange={(v) => setValues((cur) => ({ ...cur, [f.key]: v }))} />
                    ))}
                  </div>
                ) : null}
                {wantsFoot ? (
                  <div className="card-flat p-5">
                    <p className="flex items-center gap-2 text-lg font-black tracking-[-0.03em]"><Footprints size={18} className="text-accent" /> Your foot</p>
                    <p className="mt-1 text-xs text-muted">Stand on paper against a wall and mark the longest toe. Measure heel to mark. Footwear is sized separately from clothing.</p>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="foot-length" className="label-xs">Foot length <span className="normal-case tracking-normal">(required)</span></label>
                        <div className="relative mt-2">
                          <input id="foot-length" inputMode="decimal" className="input-base pr-12" value={footLength} onChange={(e) => setFootLength(e.target.value)} placeholder={unit === "cm" ? "e.g. 26" : "e.g. 10.2"} />
                          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">{lengthUnitLabel(unit)}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-muted">Usual range: {FOOT_LENGTH_LIMITS_MM[segment === "kids" ? "kids" : "adult"].map((mm) => footFromMm(mm, unit)).join("–")} {lengthUnitLabel(unit)}</p>
                      </div>
                      <div>
                        <label htmlFor="foot-width" className="label-xs">Foot width <span className="normal-case tracking-normal">(optional)</span></label>
                        <div className="relative mt-2">
                          <input id="foot-width" inputMode="decimal" className="input-base pr-12" value={footWidth} onChange={(e) => setFootWidth(e.target.value)} placeholder={unit === "cm" ? "e.g. 10" : "e.g. 3.9"} />
                          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">{lengthUnitLabel(unit)}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-muted">Across the widest part of the foot.</p>
                      </div>
                    </div>
                    {errors.foot ? <p className="mt-2 text-sm text-rose-700">{errors.foot}</p> : null}
                  </div>
                ) : null}
                {warnings.length > 0 ? (
                  <ul className="rounded-2xl border border-amber-600/30 bg-amber-50 p-4 text-sm text-amber-900">
                    {warnings.map((w) => <li key={w}>{w}</li>)}
                  </ul>
                ) : null}
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-7">
                {clothingFocus ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {FIT_PREFS.map((f) => (
                      <button key={f} type="button" aria-pressed={fit === f} onClick={() => setFit(f)} className={cn("card-flat p-5 text-left", fit === f ? "border-accent ring-4 ring-accent/15" : "hover:border-foreground/30")}>
                        <span className="block text-xl font-black tracking-[-0.03em]">{FIT_PREF_LABELS[f]}</span>
                        <span className="mt-1 block text-sm text-muted">{FIT_PREF_HELP[f]}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
                {wantsFoot ? (
                  <div>
                    <p className="label-xs">Preferred shoe fit</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {SHOE_FITS.map((f) => (
                        <button key={f} type="button" aria-pressed={shoeFit === f} onClick={() => setShoeFit(f)} className={cn("rounded-full border px-4 py-2 text-sm", shoeFit === f ? "border-foreground bg-foreground text-background" : "border-border bg-white")}>
                          {SHOE_FIT_LABELS[f]}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {step === 4 && saved ? <Done member={saved} onExplore={() => router.push("/explore")} onDashboard={() => router.push("/dashboard")} /> : null}
          </motion.div>
        </AnimatePresence>

        {step < 4 ? (
          <div className="mt-10 flex items-center justify-between gap-3">
            <button type="button" onClick={back} disabled={step === 0} className="btn-ghost"><ArrowLeft size={16} /> Back</button>
            {step < 3 ? (
              <button type="button" onClick={next} disabled={(step === 1 && shopping.length === 0) || (step === 0 && !segment)} className="btn-primary">Continue <ArrowRight size={16} /></button>
            ) : (
              <button type="button" onClick={finish} className="btn-accent">{editing ? "Save changes" : "Create Fit Passport"} <Check size={16} /></button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FieldRow({ def, unit, value, error, helpOpen, onHelp, onChange }: { def: FieldDef; unit: UnitSystem; value: string; error?: string; helpOpen: boolean; onHelp: () => void; onChange: (v: string) => void }) {
  const glyph = GLYPHS[def.key];
  const suffix = def.kind === "weight" ? weightUnitLabel(unit) : lengthUnitLabel(unit);
  return (
    <div className="card-flat p-4">
      <div className="flex items-start gap-3">
        {glyph ? <MeasurementGlyph kind={glyph} /> : <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-black/[0.07] bg-background"><Ruler size={18} className="text-accent" /></span>}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={`f-${def.key}`} className="text-sm font-bold">
              {def.label} <span className="text-[11px] font-medium text-muted">{def.required ? "required" : "optional"}</span>
            </label>
            <button type="button" onClick={onHelp} aria-expanded={helpOpen} aria-label={`How to measure ${def.label}`} className="text-muted hover:text-accent"><CircleHelp size={16} /></button>
          </div>
          <div className="relative mt-2">
            <input id={`f-${def.key}`} inputMode="decimal" className="input-base pr-12" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(error)} placeholder={formatRange(def, unit)} />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">{suffix}</span>
          </div>
        </div>
      </div>
      {helpOpen ? <p className="mt-3 rounded-xl bg-accent-soft/60 p-3 text-xs leading-relaxed text-accent-strong">{def.help}</p> : null}
      {error ? <p className="mt-2 text-sm text-rose-700">{error}</p> : null}
    </div>
  );
}

function Done({ member, onExplore, onDashboard }: { member: Member; onExplore: () => void; onDashboard: () => void }) {
  const picks = useMemo(() => {
    const focus = member.shoppingFor;
    const pool = productsFor({ segment: member.segment }).concat(member.segment === "unisex" ? [] : productsFor({ segment: "unisex" }).filter((p) => member.segment !== "kids")).filter((p) => focus.includes(focusForCategory(p.category)));
    const ranked = rankProducts(member, pool);
    const seen = new Set<string>();
    const out: typeof ranked = [];
    for (const r of ranked) {
      if (!r.result.available || seen.has(r.product.category)) continue;
      seen.add(r.product.category);
      out.push(r);
      if (out.length === 3) break;
    }
    return out;
  }, [member]);
  const shoes = useMemo(() => (member.shoppingFor.includes("footwear") ? rankShoes(member, shoesFor({ segment: member.segment })).filter((r) => r.result.available).slice(0, 1) : []), [member]);

  return (
    <div>
      <p className="text-[15px] leading-relaxed text-muted">
        <strong className="text-foreground">{member.name}</strong>&rsquo;s passport is saved on this device. Here are your first matches. Scores compare your measurements with sample garment data.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {picks.map((r) => <ProductTile key={r.product.id} product={r.product} result={r.result} />)}
        {shoes.map((r) => <ShoeTile key={r.shoe.id} shoe={r.shoe} result={r.result} />)}
      </div>
      {picks.length === 0 && shoes.length === 0 ? <p className="mt-4 text-sm text-muted">Add a few more measurements from your dashboard to see matches.</p> : null}
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={onExplore} className="btn-primary">Explore products <ArrowRight size={16} /></button>
        <button type="button" onClick={onDashboard} className="btn-secondary">Open dashboard</button>
      </div>
      <p className="mt-5 text-xs text-muted">All garment and shoe measurements in this prototype are labelled sample demo data, not official brand data.</p>
    </div>
  );
}
