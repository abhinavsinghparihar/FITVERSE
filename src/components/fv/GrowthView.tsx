"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Baby, Trash2 } from "lucide-react";
import { passportDrift, remeasureIntervalMonths, summarizeGrowth, validateGrowthRecord } from "@/lib/universal/growth";
import { AGE_GROUP_LABELS, type GrowthRecord } from "@/lib/universal/types";
import { formatFoot, formatLength, footToMm, parseNumberInput, toCm, toKg } from "@/lib/universal/units";
import { useFamily } from "./FamilyProvider";
import { MemberSwitcher } from "./MemberSwitcher";
import { DemoTag, EmptyPassport, PageHeader } from "./ui";

function Sparkline({ points, label }: { points: Array<{ date: string; value: number }>; label: string }) {
  if (points.length < 2) return <p className="text-sm text-muted">Add at least two records to see a trend.</p>;
  const w = 320;
  const h = 110;
  const pad = 14;
  const t0 = new Date(points[0].date).getTime();
  const t1 = new Date(points[points.length - 1].date).getTime() || t0 + 1;
  const vs = points.map((p) => p.value);
  const min = Math.min(...vs);
  const max = Math.max(...vs);
  const x = (d: string) => pad + ((new Date(d).getTime() - t0) / Math.max(1, t1 - t0)) * (w - pad * 2);
  const y = (v: number) => h - pad - ((v - min) / Math.max(0.0001, max - min)) * (h - pad * 2);
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.date).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={label}>
      <path d={path} fill="none" stroke="#4c3df5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p) => <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r="3.5" fill="#4c3df5" />)}
      <text x={pad} y={h - 2} fontSize="9" fill="#716d66">{points[0].date}</text>
      <text x={w - pad} y={h - 2} fontSize="9" fill="#716d66" textAnchor="end">{points[points.length - 1].date}</text>
    </svg>
  );
}

export function GrowthView() {
  const { hydrated, active, activeData, addGrowth, deleteGrowth, applyGrowth, members } = useFamily();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [chest, setChest] = useState("");
  const [waist, setWaist] = useState("");
  const [foot, setFoot] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const summary = useMemo(() => summarizeGrowth(activeData.growth), [activeData.growth]);
  const drift = useMemo(() => (active ? passportDrift(active, activeData.growth) : null), [active, activeData.growth]);
  const unit = active?.unit ?? "cm";
  const kids = members.filter((m) => m.segment === "kids");
  const latest = summary.points[summary.points.length - 1]?.record;
  const monthsSince = latest ? Math.max(0, Math.floor((Date.now() - new Date(latest.date).getTime()) / (30.4 * 86_400_000))) : null;
  const interval = active ? remeasureIntervalMonths(active.ageGroup) : 4;

  function submit(e: { preventDefault: () => void }) {
    e.preventDefault();
    const num = (t: string) => parseNumberInput(t);
    const h = num(height);
    const wt = num(weight);
    const c = num(chest);
    const wa = num(waist);
    const f = num(foot);
    const bad = [h, wt, c, wa, f].some((v) => v !== undefined && Number.isNaN(v));
    if (bad) {
      setError("Use numbers only.");
      return;
    }
    const record = {
      date,
      heightCm: h !== undefined ? toCm(h, unit) : undefined,
      weightKg: wt !== undefined ? toKg(wt, unit) : undefined,
      chestCm: c !== undefined ? toCm(c, unit) : undefined,
      waistCm: wa !== undefined ? toCm(wa, unit) : undefined,
      footLengthMm: f !== undefined ? footToMm(f, unit) : undefined,
    };
    const message = validateGrowthRecord(record);
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    addGrowth({ date, heightCm: record.heightCm as number, weightKg: record.weightKg, chestCm: record.chestCm, waistCm: record.waistCm, footLengthMm: record.footLengthMm, note: note.trim() ? note.trim().slice(0, 140) : undefined });
    setHeight(""); setWeight(""); setChest(""); setWaist(""); setFoot(""); setNote("");
  }

  if (!hydrated) return null;
  const records: GrowthRecord[] = [...activeData.growth].sort((a, b) => (a.date < b.date ? 1 : -1));
  const heightPts = summary.points.map((p) => ({ date: p.record.date, value: unit === "cm" ? p.record.heightCm : Math.round((p.record.heightCm / 2.54) * 10) / 10 }));

  return (
    <div className="pb-24">
      <PageHeader eyebrow="Kids Growth Tracker" title="Track growth." accent="Size up on time.">
        Log measurements whenever you measure. The tracker shows what you recorded; it never predicts growth and never changes a passport on its own.
      </PageHeader>
      <div className="section-shell mt-8 space-y-6">
        <MemberSwitcher />
        {members.length === 0 ? <EmptyPassport text="Create a kid's Fit Passport to start tracking growth." /> : null}
        {active && active.segment !== "kids" ? (
          <div className="card p-6">
            <p className="flex items-center gap-2 text-lg font-bold"><Baby size={18} className="text-accent" /> The growth tracker is for kids&rsquo; profiles.</p>
            <p className="mt-2 text-sm text-muted">{kids.length > 0 ? "Choose a kids profile above." : "Add a kids profile to use it."}</p>
            <Link href="/passport?for=kids" className="btn-primary btn-sm mt-4">Add a kids profile</Link>
          </div>
        ) : null}

        {active && active.segment === "kids" ? (
          <>
            {drift?.changed ? (
              <div className="rounded-2xl border border-accent/30 bg-accent-soft/60 p-4 text-sm text-accent-strong">
                <p className="font-semibold">Your latest record differs from {active.name}&rsquo;s passport.</p>
                <p className="mt-1">
                  {drift.height !== null && Math.abs(drift.height) >= 0.1 ? `Height ${drift.height > 0 ? "+" : "−"}${Math.abs(drift.height)} cm. ` : ""}
                  {drift.chest !== null && Math.abs(drift.chest) >= 0.1 ? `Chest ${drift.chest > 0 ? "+" : "−"}${Math.abs(drift.chest)} cm. ` : ""}
                  {drift.foot !== null && Math.abs(drift.foot) >= 1 ? `Foot ${drift.foot > 0 ? "+" : "−"}${Math.abs(drift.foot)} mm. ` : ""}
                  Recommendations still use the passport until you choose to update it.
                </p>
                {latest ? <button type="button" className="btn-accent btn-sm mt-3" onClick={() => applyGrowth(latest.id)}>Update passport from latest record</button> : null}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="card p-5"><p className="label-xs">Profile</p><p className="mt-2 text-xl font-black tracking-[-0.03em]">{active.name}</p><p className="text-sm text-muted">{active.ageGroup ? AGE_GROUP_LABELS[active.ageGroup] : "Kids"} {active.isDemo ? <DemoTag className="ml-1" /> : null}</p></div>
              <div className="card p-5"><p className="label-xs">Records</p><p className="mt-2 text-xl font-black">{summary.recordCount}</p><p className="text-sm text-muted">{summary.firstDate && summary.lastDate ? `${summary.firstDate} → ${summary.lastDate}` : "None yet"}</p></div>
              <div className="card p-5"><p className="label-xs">Height change</p><p className="mt-2 text-xl font-black">{summary.totalHeightChangeCm === null ? "—" : `${summary.totalHeightChangeCm > 0 ? "+" : ""}${summary.totalHeightChangeCm} cm`}</p><p className="text-sm text-muted">{summary.heightPerMonthCm === null ? "Needs two records 2+ weeks apart" : `about ${summary.heightPerMonthCm} cm per month recorded`}</p></div>
              <div className="card p-5"><p className="label-xs">Foot change</p><p className="mt-2 text-xl font-black">{summary.footPerMonthMm === null ? "—" : `${summary.footPerMonthMm} mm/mo`}</p><p className="text-sm text-muted">{monthsSince !== null ? `Last measured ${monthsSince === 0 ? "this month" : `${monthsSince} mo ago`}` : "Add your first record"}</p></div>
            </div>

            {monthsSince !== null && monthsSince >= interval ? <p className="rounded-2xl border border-amber-600/30 bg-amber-50 p-4 text-sm text-amber-900">It has been {monthsSince} months since the last record. For this age group, re-measuring about every {interval} months is a good habit. This is a guideline, not a prediction.</p> : null}

            <div className="grid gap-4 lg:grid-cols-12">
              <div className="card p-5 lg:col-span-7">
                <p className="label-xs">Height over time ({unit})</p>
                <div className="mt-3"><Sparkline points={heightPts} label="Recorded height over time" /></div>
              </div>
              <form className="card p-5 lg:col-span-5" onSubmit={submit}>
                <p className="label-xs">Add a record</p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="col-span-2"><label htmlFor="g-date" className="text-xs font-semibold">Date</label><input id="g-date" type="date" max={today} className="input-base mt-1" value={date} onChange={(e) => setDate(e.target.value)} /></div>
                  <div><label htmlFor="g-h" className="text-xs font-semibold">Height ({unit})</label><input id="g-h" inputMode="decimal" className="input-base mt-1" value={height} onChange={(e) => setHeight(e.target.value)} /></div>
                  <div><label htmlFor="g-w" className="text-xs font-semibold">Weight ({unit === "cm" ? "kg" : "lb"}) <span className="font-normal text-muted">opt.</span></label><input id="g-w" inputMode="decimal" className="input-base mt-1" value={weight} onChange={(e) => setWeight(e.target.value)} /></div>
                  <div><label htmlFor="g-c" className="text-xs font-semibold">Chest ({unit}) <span className="font-normal text-muted">opt.</span></label><input id="g-c" inputMode="decimal" className="input-base mt-1" value={chest} onChange={(e) => setChest(e.target.value)} /></div>
                  <div><label htmlFor="g-wa" className="text-xs font-semibold">Waist ({unit}) <span className="font-normal text-muted">opt.</span></label><input id="g-wa" inputMode="decimal" className="input-base mt-1" value={waist} onChange={(e) => setWaist(e.target.value)} /></div>
                  <div className="col-span-2"><label htmlFor="g-f" className="text-xs font-semibold">Foot length ({unit}) <span className="font-normal text-muted">opt.</span></label><input id="g-f" inputMode="decimal" className="input-base mt-1" value={foot} onChange={(e) => setFoot(e.target.value)} /></div>
                  <div className="col-span-2"><label htmlFor="g-n" className="text-xs font-semibold">Note <span className="font-normal text-muted">opt.</span></label><input id="g-n" className="input-base mt-1" maxLength={140} value={note} onChange={(e) => setNote(e.target.value)} /></div>
                </div>
                {error ? <p className="mt-3 text-sm text-rose-700">{error}</p> : null}
                <button type="submit" className="btn-primary btn-sm mt-4">Save record</button>
                <p className="mt-3 text-xs text-muted">Children&rsquo;s measurements stay private to this profile.</p>
              </form>
            </div>

            <div className="card p-5">
              <p className="label-xs">All records</p>
              {records.length === 0 ? <p className="mt-3 text-sm text-muted">No records yet.</p> : (
                <ul className="mt-3 divide-y divide-border">
                  {records.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <p className="font-semibold">{r.date} {r.isSample ? <DemoTag className="ml-1" /> : null}</p>
                        <p className="text-muted">Height {formatLength(r.heightCm, unit)}{r.chestCm !== undefined ? ` · chest ${formatLength(r.chestCm, unit)}` : ""}{r.waistCm !== undefined ? ` · waist ${formatLength(r.waistCm, unit)}` : ""}{r.footLengthMm !== undefined ? ` · foot ${formatFoot(r.footLengthMm, unit)}` : ""}</p>
                        {r.note ? <p className="text-xs text-muted">{r.note}</p> : null}
                      </div>
                      <div className="flex gap-2">
                        <button type="button" className="btn-secondary btn-sm" onClick={() => applyGrowth(r.id)}>Use as current measurements</button>
                        <button type="button" aria-label="Delete record" className="rounded-full p-2 hover:bg-secondary" onClick={() => deleteGrowth(r.id)}><Trash2 size={15} /></button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
