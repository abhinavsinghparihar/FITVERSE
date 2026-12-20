"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, Heart, Pencil, Trash2 } from "lucide-react";
import { UBRAND_MAP } from "@/data/universal/brands";
import { getProduct } from "@/data/universal/catalog";
import { DIMENSION_LABELS, recommendForProduct } from "@/lib/universal/engine";
import { CATEGORY_DEFS, FEEDBACK_LABELS, SEGMENT_LABELS, categoryLabel } from "@/lib/universal/types";
import { formatLength } from "@/lib/universal/units";
import { useFamily } from "./FamilyProvider";
import { FeedbackForm } from "./FeedbackForm";
import { MemberSwitcher } from "./MemberSwitcher";
import { CompatChip, DimensionTable, EmptyPassport, GarmentArt, SizeResultCard, StatusBadge } from "./ui";

export function ProductDetailView({ productId }: { productId: string }) {
  const { hydrated, active, activeData, isSaved, toggleSaved, addFeedback, updateFeedback, deleteFeedback, recordRecent, enterDemo } = useFamily();
  const product = getProduct(productId);
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const result = useMemo(() => (product && active ? recommendForProduct(active, product, activeData.feedback) : null), [product, active, activeData.feedback]);

  useEffect(() => {
    if (result && result.available && product) {
      recordRecent({ productId: product.id, recommendedSize: result.recommendedSize, alternativeSize: result.alternativeSize, fitScore: result.fitScore });
    }
    // recordRecent ignores identical repeats, so this cannot loop.
  }, [result, product, recordRecent]);

  if (!product) return null;
  const brand = UBRAND_MAP[product.brandId]?.name ?? product.brandId;
  const def = CATEGORY_DEFS[product.category];
  const entries = activeData.feedback.filter((f) => f.productId === product.id);
  const unit = active?.unit ?? "cm";
  const chartDims = Array.from(new Set(product.availableSizes.flatMap((s) => Object.keys(product.sizeChart[s]) as Array<keyof typeof DIMENSION_LABELS>)));

  return (
    <div className="pb-24 pt-28 sm:pt-32">
      <div className="section-shell">
        <nav className="text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/explore" className="hover:text-foreground">Explore</Link> / <Link href={`/explore?brand=${product.brandId}`} className="hover:text-foreground">{brand}</Link> / {product.name}
        </nav>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <GarmentArt category={product.category} color={product.colorHex} className="aspect-square w-full" />
            <p className="mt-3 text-xs text-muted">Illustration only. Colour shown is approximate.</p>
          </div>

          <div className="lg:col-span-7">
            <p className="label-xs">{brand} · {SEGMENT_LABELS[product.segment]} · {categoryLabel(product.category)}</p>
            <h1 className="display mt-3 text-[clamp(2rem,4.5vw,3.6rem)]">{product.name}</h1>
            <p className="mt-3 text-muted">{product.description}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
              <span className="font-bold">₹{product.price.toLocaleString("en-IN")}</span>
              <span className="text-muted">{product.colorName} · {product.material} · {product.fitType} fit{product.shoulderFit ? ` · ${product.shoulderFit.toLowerCase()} shoulders` : ""}</span>
              <StatusBadge status={product.verificationStatus} />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {active ? (
                <button type="button" onClick={() => toggleSaved(product.id)} aria-pressed={isSaved(product.id)} className="btn-secondary btn-sm">
                  <Heart size={14} className={isSaved(product.id) ? "fill-accent text-accent" : ""} /> {isSaved(product.id) ? "Saved" : "Save"}
                </button>
              ) : null}
              <Link href={`/compare?segment=${product.segment === "unisex" ? "men" : product.segment}&category=${product.category}&from=${product.brandId}`} className="btn-secondary btn-sm">
                <ArrowLeftRight size={14} /> Compare in other brands
              </Link>
            </div>

            <div className="mt-8">
              {!hydrated ? null : !active || !result ? (
                <div>
                  <EmptyPassport text="Create a Fit Passport to see your size for this product." />
                  <button type="button" onClick={() => enterDemo()} className="mt-3 text-sm font-medium text-accent underline-offset-4 hover:underline">Or view this with demo profiles</button>
                </div>
              ) : (
                <div className="space-y-4">
                  <MemberSwitcher />
                  <SizeResultCard result={result} unit={unit} title={`Recommended size for ${active.name}`} />
                  {result.available ? (
                    <>
                      <div className="card p-5">
                        <p className="label-xs">Dimension by dimension</p>
                        <div className="mt-3"><DimensionTable dims={result.dimensions} unit={unit} /></div>
                      </div>
                      <div className="card p-5">
                        <p className="label-xs">Every size, compared</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {result.evaluations.map((e) => (
                            <span key={e.size} className={`rounded-full border px-3 py-1.5 text-sm ${e.isBest ? "border-foreground bg-foreground text-background" : e.isAlternative ? "border-accent bg-accent-soft text-accent-strong" : "border-border bg-white"}`}>
                              {e.size} · {Math.round(e.fitScore)}
                            </span>
                          ))}
                        </div>
                        {result.memory.reasons.length > 0 ? <ul className="mt-3 space-y-1 text-xs text-muted">{result.memory.reasons.map((r) => <li key={r}>{r}</li>)}</ul> : null}
                      </div>
                    </>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>

        <section className="mt-12 grid gap-8 lg:grid-cols-12">
          <div className="card p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="label-xs">Garment measurements (flat, cm unless noted)</p>
              <StatusBadge status={product.verificationStatus} compact />
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-[11px] uppercase tracking-[0.14em] text-muted">
                    <th className="py-2 pr-3">Size</th>
                    {chartDims.map((d) => <th key={d} className="py-2 pr-3">{DIMENSION_LABELS[d]}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {product.availableSizes.map((s) => (
                    <tr key={s} className={`border-b border-border/60 last:border-0 ${result?.available && result.recommendedSize === s ? "bg-accent-soft/50 font-semibold" : ""}`}>
                      <td className="py-2 pr-3">{s}</td>
                      {chartDims.map((d) => {
                        const v = product.sizeChart[s][d];
                        return <td key={d} className="py-2 pr-3">{v === undefined ? "—" : unit === "in" ? formatLength(v, "in") : v}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="mt-4 grid gap-1 text-xs text-muted sm:grid-cols-2">
              <div><dt className="inline font-semibold text-foreground">Source: </dt><dd className="inline">{product.measurementSource}</dd></div>
              <div><dt className="inline font-semibold text-foreground">Status: </dt><dd className="inline">{product.verificationStatus}</dd></div>
              <div><dt className="inline font-semibold text-foreground">Last verified: </dt><dd className="inline">{product.lastVerifiedAt ?? "never (not verified)"}</dd></div>
              <div><dt className="inline font-semibold text-foreground">Last reviewed: </dt><dd className="inline">{product.lastCheckedAt}</dd></div>
            </dl>
            {def.scored.includes("length") ? <p className="mt-3 text-xs text-muted">Garment length is compared with a height-based guide, not a body measurement.</p> : null}
          </div>

          <div className="card p-5 lg:col-span-5">
            <p className="label-xs">Fit Memory</p>
            <h2 className="mt-2 text-xl font-black tracking-[-0.03em]">Bought it? Tell us how it fit.</h2>
            {!active ? (
              <p className="mt-2 text-sm text-muted">Create a Fit Passport to save feedback.</p>
            ) : (
              <>
                {entries.map((entry) =>
                  editing === entry.id ? (
                    <div key={entry.id} className="mt-4 rounded-2xl border border-border p-4">
                      <FeedbackForm dims={def.scored} sizes={product.availableSizes} initial={entry.feedback} initialSize={entry.purchasedSize} submitLabel="Update feedback" onSubmit={(m, s) => { updateFeedback(entry.id, m, s); setEditing(null); }} onCancel={() => setEditing(null)} />
                    </div>
                  ) : (
                    <div key={entry.id} className="mt-4 rounded-2xl border border-border bg-background/60 p-4 text-sm">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold">{entry.purchasedSize ? `Size ${entry.purchasedSize}` : "Size not noted"}{entry.isSample ? " · demo" : ""}</p>
                        <div className="flex gap-1">
                          <button type="button" onClick={() => setEditing(entry.id)} aria-label="Edit feedback" className="rounded-full p-1.5 hover:bg-white"><Pencil size={14} /></button>
                          <button type="button" onClick={() => deleteFeedback(entry.id)} aria-label="Delete feedback" className="rounded-full p-1.5 hover:bg-white"><Trash2 size={14} /></button>
                        </div>
                      </div>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {(Object.keys(entry.feedback) as Array<keyof typeof DIMENSION_LABELS>).map((d) => (
                          <li key={d}><CompatChip level={entry.feedback[d] === "perfect" ? "High" : "Medium"}>{DIMENSION_LABELS[d]}: {FEEDBACK_LABELS[entry.feedback[d]!]}</CompatChip></li>
                        ))}
                      </ul>
                    </div>
                  ),
                )}
                {showForm ? (
                  <div className="mt-4 rounded-2xl border border-border p-4">
                    <FeedbackForm dims={def.scored} sizes={product.availableSizes} onSubmit={(m, s) => { addFeedback({ productId: product.id, productName: product.name, brandId: product.brandId, segment: product.segment, category: product.category, fitType: product.fitType, purchasedSize: s, feedback: m }); setShowForm(false); }} onCancel={() => setShowForm(false)} />
                  </div>
                ) : (
                  <button type="button" onClick={() => setShowForm(true)} className="btn-secondary btn-sm mt-4">Add feedback</button>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
