"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { UBRAND_MAP } from "@/data/universal/brands";
import { brandsFor, translateSize, translatorCategories, translatorSizes } from "@/lib/universal/translator";
import { formatDifference } from "@/lib/universal/engine";
import { SEGMENTS, SEGMENT_LABELS, categoryLabel, type CategoryId, type Segment } from "@/lib/universal/types";
import { formatLength } from "@/lib/universal/units";
import { useFamily } from "./FamilyProvider";
import { MemberSwitcher } from "./MemberSwitcher";
import { Select } from "./Select";
import { CompatChip, PageHeader, ScoreMeter, StatusBadge } from "./ui";
import { overallCompatibility } from "@/lib/universal/engine";

export function TranslatorView() {
  const params = useSearchParams();
  const { hydrated, active, activeData, recordComparison } = useFamily();
  const [segment, setSegment] = useState<Segment>("men");
  const [category, setCategory] = useState<CategoryId>("tshirts");
  const [fromBrand, setFromBrand] = useState("hm");
  const [fromSize, setFromSize] = useState("M");
  const [toBrand, setToBrand] = useState("zara");
  const [init, setInit] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!hydrated || init) return;
    const s = params.get("segment");
    const c = params.get("category");
    const f = params.get("from");
    let seg: Segment = active && active.segment !== "unisex" ? active.segment : "men";
    if (s && (SEGMENTS as readonly string[]).includes(s)) seg = s as Segment;
    const cats = translatorCategories(seg);
    setSegment(seg);
    setCategory(c && cats.includes(c as CategoryId) ? (c as CategoryId) : cats[0]);
    if (f && UBRAND_MAP[f]) setFromBrand(f);
    setInit(true);
  }, [hydrated, init, params, active]);

  const categories = useMemo(() => translatorCategories(segment), [segment]);
  const safeCategory = categories.includes(category) ? category : categories[0];
  const brands = useMemo(() => brandsFor(segment, safeCategory), [segment, safeCategory]);
  const fromB = brands.includes(fromBrand) ? fromBrand : brands[0];
  const toB = brands.includes(toBrand) && toBrand !== fromB ? toBrand : (brands.find((b) => b !== fromB) ?? fromB);
  const fromSizes = useMemo(() => translatorSizes(fromB, segment, safeCategory), [fromB, segment, safeCategory]);
  const fromS = fromSizes.includes(fromSize) ? fromSize : (fromSizes[Math.floor(fromSizes.length / 2)] ?? fromSizes[0]);

  const translation = useMemo(() => translateSize({ segment, category: safeCategory, fromBrandId: fromB, fromSize: fromS, toBrandId: toB }), [segment, safeCategory, fromB, fromS, toB]);
  const unit = active?.unit ?? "cm";

  useEffect(() => setSaved(false), [segment, safeCategory, fromB, fromS, toB]);

  return (
    <div className="pb-24">
      <PageHeader eyebrow="Size Translator" title="M at one brand" accent="is not M at another.">
        Compare any size across brands using garment measurements. Identical labels never mean identical fit.
      </PageHeader>
      <div className="section-shell mt-8 space-y-6">
        <MemberSwitcher />
        <div className="card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <Select label="Collection" value={segment} onChange={(v) => { const s = v as Segment; setSegment(s); setCategory(translatorCategories(s)[0]); }}>
            {SEGMENTS.map((s) => <option key={s} value={s}>{SEGMENT_LABELS[s]}</option>)}
          </Select>
          <Select label="Category" value={safeCategory} onChange={(v) => setCategory(v as CategoryId)}>
            {categories.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
          </Select>
          <Select label="From brand" value={fromB} onChange={setFromBrand}>
            {brands.map((b) => <option key={b} value={b}>{UBRAND_MAP[b].name}</option>)}
          </Select>
          <Select label="Your size there" value={fromS ?? ""} onChange={setFromSize}>
            {fromSizes.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select label="To brand" value={toB} onChange={setToBrand}>
            {brands.filter((b) => b !== fromB).map((b) => <option key={b} value={b}>{UBRAND_MAP[b].name}</option>)}
          </Select>
        </div>

        {!translation.ok ? (
          <div className="card p-6"><p className="text-lg font-bold">{translation.reason}</p></div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="card p-6 lg:col-span-5">
              <p className="label-xs">Estimated equivalent</p>
              <p className="mt-3 flex flex-wrap items-center gap-3 text-[clamp(1.6rem,4vw,2.4rem)] font-black leading-none tracking-[-0.05em]">
                {UBRAND_MAP[translation.fromBrandId].name} {translation.fromSize} <ArrowRight className="text-accent" /> {UBRAND_MAP[translation.toBrandId].name} {translation.best.size}
              </p>
              <div className="mt-5 max-w-xs">
                <p className="text-sm font-semibold">Compatibility: {translation.best.score}/100</p>
                <div className="mt-2"><ScoreMeter score={translation.best.score} /></div>
              </div>
              {translation.alternative ? <p className="mt-4 text-sm text-muted">Recommended alternative: <strong className="text-foreground">{translation.alternative.size}</strong> (compatibility {translation.alternative.score}/100)</p> : null}
              {translation.sameLabelCaution ? <p className="mt-3 rounded-xl border border-amber-600/30 bg-amber-50 p-3 text-sm text-amber-900">{translation.sameLabelCaution}</p> : null}
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-4 text-xs text-muted">
                <StatusBadge status={translation.dataStatus} />
                <span>{translation.dataQuality}</span>
              </div>
              {active ? (
                <button type="button" disabled={saved} className="btn-secondary btn-sm mt-4" onClick={() => { recordComparison({ fromBrandId: translation.fromBrandId, fromSize: translation.fromSize, toBrandId: translation.toBrandId, toSize: translation.best.size, segment: translation.segment, category: translation.category, score: translation.best.score }); setSaved(true); }}>
                  {saved ? "Saved to your dashboard" : `Save for ${active.name}`}
                </button>
              ) : null}
            </div>
            <div className="card p-6 lg:col-span-7">
              <p className="label-xs">Measurement differences ({UBRAND_MAP[translation.toBrandId].name} {translation.best.size} vs {UBRAND_MAP[translation.fromBrandId].name} {translation.fromSize})</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-sm">
                  <thead><tr className="border-b border-border text-[11px] uppercase tracking-[0.14em] text-muted"><th className="py-2">Dimension</th><th>{UBRAND_MAP[translation.fromBrandId].name}</th><th>{UBRAND_MAP[translation.toBrandId].name}</th><th>Difference</th><th>Compatibility</th></tr></thead>
                  <tbody>
                    {translation.best.dimensions.map((d) => (
                      <tr key={d.dimension} className="border-b border-border/60 last:border-0">
                        <td className="py-2.5 font-medium">{d.label}</td><td>{formatLength(d.fromCm, unit)}</td><td>{formatLength(d.toCm, unit)}</td><td>{formatDifference(d.differenceCm)}</td><td><CompatChip level={d.compatibility} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-sm text-muted">Overall: <CompatChip level={overallCompatibility(translation.best.score)} /> · Garment measurements, not body measurements. For your own size, use a product page: <Link href="/explore" className="text-accent underline-offset-4 hover:underline">Explore products</Link>.</p>
            </div>
          </div>
        )}
        {active && activeData.comparisons.length > 0 ? <p className="text-xs text-muted">{activeData.comparisons.length} saved comparisons are on your dashboard.</p> : null}
      </div>
    </div>
  );
}
