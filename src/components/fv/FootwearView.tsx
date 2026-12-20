"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Footprints } from "lucide-react";
import { getShoe, SHOES } from "@/data/universal/catalog";
import { UBRAND_MAP } from "@/data/universal/brands";
import {
  SHOE_SYSTEM_LABELS,
  convertShoeSize,
  genericShoeSize,
  kidsLabel,
  lastKindFor,
  rankShoes,
  recommendShoe,
  type LastKind,
  type ShoeSystem,
} from "@/lib/universal/footwear";
import { FOOT_LENGTH_LIMITS_MM } from "@/lib/universal/measurements";
import { SEGMENTS, SEGMENT_LABELS, SHOE_FITS, SHOE_FIT_LABELS, SHOE_TYPES, SHOE_TYPE_LABELS, type Segment, type ShoeFit, type ShoeType, type UnitSystem } from "@/lib/universal/types";
import { footFromMm, footToMm, lengthUnitLabel, parseNumberInput } from "@/lib/universal/units";
import { cn } from "@/lib/utils";
import { useFamily } from "./FamilyProvider";
import { MemberSwitcher } from "./MemberSwitcher";
import { ShoeTile } from "./ProductTile";
import { Select } from "./Select";
import { PageHeader, ScoreMeter, StatusBadge } from "./ui";

export function FootwearView() {
  const params = useSearchParams();
  const { hydrated, active, updateMember, isSaved, toggleSaved } = useFamily();
  const [segment, setSegment] = useState<Segment>("men");
  const [unit, setUnit] = useState<UnitSystem>("cm");
  const [footLength, setFootLength] = useState("");
  const [footWidth, setFootWidth] = useState("");
  const [fit, setFit] = useState<ShoeFit>("regular");
  const [type, setType] = useState<ShoeType>("sneakers");
  const [system, setSystem] = useState<ShoeSystem>("uk-india");
  const [shoeId, setShoeId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [convSystem, setConvSystem] = useState<ShoeSystem>("uk-india");
  const [convValue, setConvValue] = useState("8");
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  useEffect(() => {
    const s = params.get("shoe");
    if (s) setShoeId(s);
  }, [params]);

  useEffect(() => {
    if (!hydrated) return;
    const key = active ? `${active.id}:${active.updatedAt}` : "none";
    if (key === loadedFor) return;
    setLoadedFor(key);
    if (!active) return;
    setSegment(active.segment);
    setUnit(active.unit);
    setFootLength(active.foot.lengthMm !== undefined ? String(footFromMm(active.foot.lengthMm, active.unit)) : "");
    setFootWidth(active.foot.widthMm !== undefined ? String(footFromMm(active.foot.widthMm, active.unit)) : "");
    setFit(active.foot.shoeFit);
    if (active.segment === "kids") setType("kids");
  }, [hydrated, active, loadedFor]);

  const parsed = useMemo(() => {
    const l = parseNumberInput(footLength);
    const w = parseNumberInput(footWidth);
    const lengthMm = l !== undefined && !Number.isNaN(l) ? footToMm(l, unit) : undefined;
    const widthMm = w !== undefined && !Number.isNaN(w) ? footToMm(w, unit) : undefined;
    const [lo, hi] = FOOT_LENGTH_LIMITS_MM[segment === "kids" ? "kids" : "adult"];
    const lengthOk = lengthMm !== undefined && lengthMm >= lo && lengthMm <= hi;
    return { lengthMm: lengthOk ? lengthMm : undefined, widthMm, invalid: lengthMm !== undefined && !lengthOk, lo, hi };
  }, [footLength, footWidth, unit, segment]);

  const person = useMemo(() => ({ name: active?.name ?? "You", segment, foot: { lengthMm: parsed.lengthMm, widthMm: parsed.widthMm, shoeFit: fit } }), [active, segment, parsed.lengthMm, parsed.widthMm, fit]);
  const kind: LastKind = lastKindFor(segment);
  const generic = useMemo(() => genericShoeSize(person, type), [person, type]);
  const ranked = useMemo(() => rankShoes(person, SHOES.filter((s) => s.segment === segment || (s.segment === "unisex" && segment !== "kids"))).filter((r) => type === "kids" ? r.shoe.shoeType === "kids" : r.shoe.shoeType === type), [person, segment, type]);
  const selectedShoe = shoeId ? getShoe(shoeId) : undefined;
  const selectedResult = selectedShoe ? recommendShoe(person, selectedShoe) : null;
  const conv = useMemo(() => {
    const n = parseNumberInput(convValue);
    return n === undefined || Number.isNaN(n) ? null : convertShoeSize(convSystem, n, kind);
  }, [convSystem, convValue, kind]);

  const label = (set: { uk: string; us: string; eu: string }) => (system === "uk-india" ? set.uk : system === "us" ? set.us : set.eu);
  const typeOptions = segment === "kids" ? (["kids", "sandals", "sneakers"] as ShoeType[]) : SHOE_TYPES.filter((t) => t !== "kids");

  function saveToPassport() {
    if (!active) return;
    if (parsed.lengthMm === undefined) {
      setError("Enter a valid foot length first.");
      return;
    }
    setError(null);
    updateMember(active.id, {
      foot: { lengthMm: parsed.lengthMm, widthMm: parsed.widthMm, shoeFit: fit },
      shoppingFor: Array.from(new Set([...active.shoppingFor, "footwear" as const])),
    });
  }

  return (
    <div className="pb-24">
      <PageHeader eyebrow="Footwear" title="Shoes need" accent="their own sizing.">
        Footwear is sized from your foot, never from clothing sizes. Enter your foot length (and width if you can) and we compare it with each shoe&rsquo;s inside measurements.
      </PageHeader>
      <div className="section-shell mt-8 space-y-8">
        <MemberSwitcher />
        {hydrated && !active ? <p className="text-sm text-muted">You can try this without a passport. <a href="/passport" className="font-semibold text-accent underline-offset-4 hover:underline">Create one</a> to save your foot size.</p> : null}

        <section className="card grid gap-5 p-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="label-xs">Your foot</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Select label="Collection" value={segment} onChange={(v) => { setSegment(v as Segment); setType(v === "kids" ? "kids" : "sneakers"); }}>
                {SEGMENTS.map((s) => <option key={s} value={s}>{SEGMENT_LABELS[s]}</option>)}
              </Select>
              <div>
                <p className="label-xs">Units</p>
                <div className="mt-2 inline-flex rounded-full border border-border bg-white p-1">
                  {(["cm", "in"] as const).map((u) => (
                    <button key={u} type="button" aria-pressed={unit === u} className={cn("rounded-full px-4 py-2 text-sm font-medium", unit === u ? "bg-foreground text-background" : "text-muted")} onClick={() => {
                      const conv = (t: string) => { const n = parseNumberInput(t); return n === undefined || Number.isNaN(n) ? t : String(footFromMm(footToMm(n, unit), u)); };
                      setFootLength(conv(footLength)); setFootWidth(conv(footWidth)); setUnit(u);
                    }}>{u === "cm" ? "cm" : "inches"}</button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="fw-length" className="label-xs">Foot length</label>
                <div className="relative mt-2">
                  <input id="fw-length" inputMode="decimal" className="input-base pr-12" value={footLength} onChange={(e) => setFootLength(e.target.value)} placeholder={unit === "cm" ? "e.g. 26.2" : "e.g. 10.3"} />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">{lengthUnitLabel(unit)}</span>
                </div>
                {parsed.invalid ? <p className="mt-1 text-sm text-rose-700">Usual range: {footFromMm(parsed.lo, unit)}–{footFromMm(parsed.hi, unit)} {lengthUnitLabel(unit)}.</p> : null}
              </div>
              <div>
                <label htmlFor="fw-width" className="label-xs">Foot width <span className="normal-case tracking-normal">(optional)</span></label>
                <div className="relative mt-2">
                  <input id="fw-width" inputMode="decimal" className="input-base pr-12" value={footWidth} onChange={(e) => setFootWidth(e.target.value)} placeholder={unit === "cm" ? "e.g. 10" : "e.g. 3.9"} />
                  <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">{lengthUnitLabel(unit)}</span>
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Preferred shoe fit">
              {SHOE_FITS.map((f) => <button key={f} type="button" aria-pressed={fit === f} onClick={() => setFit(f)} className={cn("rounded-full border px-4 py-2 text-sm", fit === f ? "border-foreground bg-foreground text-background" : "border-border bg-white")}>{SHOE_FIT_LABELS[f]} fit</button>)}
            </div>
            {active ? (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button type="button" className="btn-secondary btn-sm" onClick={saveToPassport}>Save to {active.name}&rsquo;s passport</button>
                {error ? <span className="text-sm text-rose-700">{error}</span> : null}
              </div>
            ) : null}
          </div>
          <div className="rounded-2xl bg-background/70 p-5 lg:col-span-5">
            <p className="flex items-center gap-2 text-sm font-bold"><Footprints size={16} className="text-accent" /> How to measure</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted">
              <li>Stand on a sheet of paper, heel against a wall.</li>
              <li>Mark the tip of your longest toe.</li>
              <li>Measure from the wall to the mark. Measure both feet; use the longer one.</li>
              <li>Do it in the evening, when feet are at their largest.</li>
            </ol>
          </div>
        </section>

        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Shoe type">
              {typeOptions.map((t) => <button key={t} type="button" role="tab" aria-selected={type === t} onClick={() => setType(t)} className={cn("rounded-full border px-4 py-2 text-sm", type === t ? "border-foreground bg-foreground text-background" : "border-border bg-white")}>{SHOE_TYPE_LABELS[t]}</button>)}
            </div>
            <div className="inline-flex rounded-full border border-border bg-white p-1" role="group" aria-label="Size system">
              {(Object.keys(SHOE_SYSTEM_LABELS) as ShoeSystem[]).map((s) => <button key={s} type="button" aria-pressed={system === s} onClick={() => setSystem(s)} className={cn("rounded-full px-4 py-1.5 text-sm font-medium", system === s ? "bg-foreground text-background" : "text-muted")}>{SHOE_SYSTEM_LABELS[s]}</button>)}
            </div>
          </div>

          <div className="card mt-4 p-6">
            {generic ? (
              <>
                <p className="label-xs">Reference size for {SHOE_TYPE_LABELS[type].toLowerCase()}</p>
                <p className="mt-2 text-[clamp(3rem,8vw,4.5rem)] font-black leading-none tracking-[-0.06em]">{label(generic.set)}</p>
                <p className="mt-2 text-sm text-muted">{SHOE_SYSTEM_LABELS[system]} · India/UK {generic.set.uk} · US {generic.set.us} · EU {generic.set.eu}</p>
                <p className="mt-3 text-sm text-muted">Aims for about {generic.targetMm} mm of inside length. This is a generic reference from a formula, not a brand chart. Check the shoe-specific results below.</p>
              </>
            ) : (
              <p className="text-lg font-bold">Not enough information to recommend a reliable size. <span className="font-normal text-muted">Add your foot length above.</span></p>
            )}
          </div>

          {selectedShoe && selectedResult ? (
            <div className="card mt-4 p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="label-xs">{UBRAND_MAP[selectedShoe.brandId]?.name} · {SHOE_TYPE_LABELS[selectedShoe.shoeType]}</p>
                  <h2 className="mt-1 text-2xl font-black tracking-[-0.04em]">{selectedShoe.name}</h2>
                </div>
                <StatusBadge status={selectedShoe.verificationStatus} />
              </div>
              {selectedResult.available ? (
                <>
                  <p className="mt-4 text-[clamp(2.6rem,7vw,3.8rem)] font-black leading-none tracking-[-0.06em]">{label(selectedResult.recommended)}</p>
                  <p className="mt-1 text-sm text-muted">India/UK {selectedResult.recommended.uk} · US {selectedResult.recommended.us} · EU {selectedResult.recommended.eu}{selectedResult.alternative ? ` · alternative UK ${selectedResult.alternative.uk}` : ""}</p>
                  <div className="mt-4 max-w-xs"><p className="text-sm font-semibold">Fit compatibility: {selectedResult.fitScore}/100</p><div className="mt-2"><ScoreMeter score={selectedResult.fitScore} /></div></div>
                  <p className="mt-4 text-[15px] leading-relaxed">{selectedResult.explanation}</p>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[360px] text-left text-sm">
                      <thead><tr className="border-b border-border text-[11px] uppercase tracking-[0.14em] text-muted"><th className="py-2">Size (UK)</th><th>Inside length</th><th>vs. target</th><th>Score</th></tr></thead>
                      <tbody>
                        {selectedResult.evaluations.map((e) => (
                          <tr key={e.uk} className={cn("border-b border-border/60 last:border-0", e.uk === selectedResult.recommended.ukValue && "bg-accent-soft/50 font-semibold")}>
                            <td className="py-2">{kind === "kids" ? kidsLabel(e.uk) : e.uk}</td><td>{e.insideLengthMm} mm</td><td>{e.differenceMm > 0 ? "+" : ""}{e.differenceMm} mm</td><td>{Math.round(e.score)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-3 text-xs text-muted">Source: {selectedResult.verification.source} · {selectedResult.verification.lastVerifiedAt ? `verified ${selectedResult.verification.lastVerifiedAt}` : `never verified · reviewed ${selectedResult.verification.lastCheckedAt}`}</p>
                </>
              ) : (
                <p className="mt-4 text-lg font-bold">{selectedResult.reason}</p>
              )}
            </div>
          ) : null}

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {ranked.map((r) => (
              <div key={r.shoe.id} className={cn(selectedShoe?.id === r.shoe.id && "rounded-[28px] ring-4 ring-accent/20")}>
                <ShoeTile shoe={r.shoe} result={r.result} saved={isSaved(r.shoe.id)} onToggleSave={active ? () => toggleSaved(r.shoe.id) : undefined} />
              </div>
            ))}
          </div>
          {ranked.length === 0 ? <p className="mt-6 text-center text-muted">No sample shoes of this type in this collection yet.</p> : null}
        </section>

        <section className="card p-6">
          <p className="label-xs">Size converter</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <Select label="From system" value={convSystem} onChange={(v) => setConvSystem(v as ShoeSystem)}>
              {(Object.keys(SHOE_SYSTEM_LABELS) as ShoeSystem[]).map((s) => <option key={s} value={s}>{SHOE_SYSTEM_LABELS[s]}</option>)}
            </Select>
            <div>
              <label htmlFor="conv-value" className="label-xs">Size</label>
              <input id="conv-value" inputMode="decimal" className="input-base mt-2" value={convValue} onChange={(e) => setConvValue(e.target.value)} />
            </div>
            <div className="flex items-end">
              {conv ? <p className="text-lg font-bold">India/UK {conv.uk} · US {conv.us} · EU {conv.eu}</p> : <p className="text-sm text-muted">Enter a size in range for {SEGMENT_LABELS[segment].toLowerCase()} footwear.</p>}
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">Conversions are approximate and use a generic formula. {segment === "unisex" ? "Unisex shoes use the men's scale. " : ""}Brands differ, so always prefer the shoe-specific result above.</p>
        </section>
      </div>
    </div>
  );
}

