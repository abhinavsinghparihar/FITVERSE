"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Tilt3D } from "@/components/ui/Tilt3D";
import { UBRAND_MAP } from "@/data/universal/brands";
import { PRODUCTS } from "@/data/universal/catalog";
import { prefersReducedMotion } from "@/lib/perf";
import { brandsFor, translateSize, translatorCategories, translatorSizes, type Translation } from "@/lib/universal/translator";
import { SEGMENTS, SEGMENT_LABELS, categoryLabel, type CategoryId, type Segment } from "@/lib/universal/types";
import { cn } from "@/lib/utils";
import { Garment3D } from "./Garment3D";
import { GarmentArt, StatusBadge } from "./ui";

function defaultCategory(segment: Segment): CategoryId {
  const cats = translatorCategories(segment);
  return cats.includes("tshirts") ? "tshirts" : cats.includes("tops") ? "tops" : cats[0];
}

function middle<T>(list: T[]): T | undefined {
  return list[Math.floor((list.length - 1) / 2)];
}

/**
 * Brand Size Wall: enter the size you wear in one brand, and see what size you
 * are in every other brand. Click a brand to see products in that size.
 * All charts are sample demo data (not official brand charts).
 */
export function BrandSizeWall({ standalone = false }: { standalone?: boolean }) {
  const [segment, setSegment] = useState<Segment>("men");
  const [category, setCategory] = useState<CategoryId>("tshirts");
  const [refBrand, setRefBrand] = useState("hm");
  const [size, setSize] = useState("M");
  const [picked, setPicked] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => translatorCategories(segment), [segment]);
  const cat = categories.includes(category) ? category : defaultCategory(segment);
  const brands = useMemo(() => brandsFor(segment, cat), [segment, cat]);
  const ref = brands.includes(refBrand) ? refBrand : brands[0];
  const sizes = useMemo(() => translatorSizes(ref, segment, cat), [ref, segment, cat]);
  const mySize = sizes.includes(size) ? size : (middle(sizes) ?? sizes[0]);

  const wall = useMemo(
    () =>
      brands
        .map((brandId) => {
          const t = translateSize({ segment, category: cat, fromBrandId: ref, fromSize: mySize, toBrandId: brandId });
          return { brandId, t: t.ok ? t : null };
        })
        .filter((r): r is { brandId: string; t: Translation } => r.t !== null),
    [brands, segment, cat, ref, mySize],
  );

  const selected = picked ? wall.find((w) => w.brandId === picked) : undefined;
  const products = useMemo(
    () => (selected ? PRODUCTS.filter((p) => p.brandId === selected.brandId && p.segment === segment && p.category === cat) : []),
    [selected, segment, cat],
  );
  const preview = PRODUCTS.find((p) => p.segment === segment && p.category === cat);

  useEffect(() => {
    if (picked && panel.current) panel.current.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
  }, [picked]);

  const Heading = standalone ? "h1" : "h2";

  return (
    <section id="brand-sizes" className="scroll-mt-24 border-b border-border py-16 sm:py-20">
      <div className="section-shell">
        <p className="eyebrow">Brand Size Wall</p>
        <Heading className="display mt-3 max-w-4xl text-balance text-[clamp(2.1rem,5.2vw,4.4rem)]">
          Tell us your size <span className="font-editorial font-normal text-accent">once.</span> See it in every brand.
        </Heading>
        <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-muted">
          Pick the size you already wear in one brand. FITVERSE compares garment measurements and shows your size in {Math.max(0, wall.length - 1)} other brands. Tap a brand to see what to buy there.
        </p>

        <div className="mt-8 grid gap-5 lg:grid-cols-12">
          <div className="card p-5 lg:col-span-4">
            <div className="mx-auto max-w-[260px]">{preview ? <Garment3D category={cat} color={preview.colorHex} /> : null}</div>
            <p className="mt-1 text-center text-[11px] text-muted">Drag to rotate</p>

            <p className="label-xs mt-5">1 · Collection</p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Collection">
              {SEGMENTS.map((s) => (
                <button key={s} type="button" aria-pressed={segment === s} onClick={() => { setSegment(s); setCategory(defaultCategory(s)); setPicked(null); }} className={cn("rounded-full border px-3.5 py-1.5 text-sm", segment === s ? "border-foreground bg-foreground text-background" : "border-border bg-white")}>
                  {SEGMENT_LABELS[s]}
                </button>
              ))}
            </div>

            <label htmlFor="wall-cat" className="label-xs mt-5 block">2 · Clothing</label>
            <select id="wall-cat" className="select-base mt-2" value={cat} onChange={(e) => { setCategory(e.target.value as CategoryId); setPicked(null); }}>
              {categories.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
            </select>

            <label htmlFor="wall-ref" className="label-xs mt-5 block">3 · I wear this size in</label>
            <select id="wall-ref" className="select-base mt-2" value={ref} onChange={(e) => { setRefBrand(e.target.value); setPicked(null); }}>
              {brands.map((b) => <option key={b} value={b}>{UBRAND_MAP[b].name}</option>)}
            </select>

            <p className="label-xs mt-5">4 · My size there</p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Your size">
              {sizes.map((s) => (
                <button key={s} type="button" aria-pressed={mySize === s} onClick={() => { setSize(s); setPicked(null); }} className={cn("min-w-[3rem] rounded-full border px-3.5 py-2 text-sm font-bold", mySize === s ? "border-accent bg-accent text-white" : "border-border bg-white")}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8">
            <ul className="grid grid-cols-2 gap-3 [perspective:1200px] sm:grid-cols-3 xl:grid-cols-4">
              {wall.map(({ brandId, t }) => {
                const brand = UBRAND_MAP[brandId];
                const isRef = brandId === ref;
                const on = picked === brandId;
                const diff = [...t.best.dimensions].sort((a, b) => Math.abs(b.differenceCm) - Math.abs(a.differenceCm))[0];
                return (
                  <li key={brandId}>
                    <Tilt3D max={10}>
                      <button type="button" onClick={() => setPicked(on ? null : brandId)} aria-pressed={on} aria-label={`${brand.name}: your size is ${t.best.size}`} className={cn("card flex h-full w-full flex-col p-4 text-left transition-shadow", on && "ring-4 ring-accent/25", isRef && "border-accent/40")}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-[11px] font-black text-white">{brand.monogram}</span>
                          {isRef ? <span className="chip-accent">Your size</span> : <span className="text-[11px] font-semibold text-muted">{t.best.score}/100</span>}
                        </div>
                        <p className="mt-3 truncate text-sm font-bold">{brand.name}</p>
                        <p className="mt-1 text-[clamp(2rem,4vw,2.8rem)] font-black leading-none tracking-[-0.06em]">{t.best.size}</p>
                        <p className="mt-2 text-[11px] leading-snug text-muted">
                          {isRef ? `You wear ${mySize} here` : `In ${brand.name} you are ${t.best.size}`}
                          {!isRef && diff ? ` · ${diff.label.toLowerCase()} ${diff.differenceCm > 0 ? "+" : "−"}${Math.abs(diff.differenceCm)} cm` : ""}
                        </p>
                      </button>
                    </Tilt3D>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-muted">Estimates from sample demo charts, not official brand charts. Identical labels are not identical fit.</p>
          </div>
        </div>

        <div ref={panel} className="mt-6">
          {selected ? (
            <div className="card p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="label-xs">{UBRAND_MAP[selected.brandId].name} · {SEGMENT_LABELS[segment]} · {categoryLabel(cat)}</p>
                  <h3 className="mt-2 text-[clamp(1.6rem,3.4vw,2.6rem)] font-black leading-tight tracking-[-0.05em]">
                    Buy size {selected.t.best.size} in {UBRAND_MAP[selected.brandId].name}
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    {selected.t.alternative ? `Closest alternative: ${selected.t.alternative.size}. ` : ""}
                    {selected.t.sameLabelCaution ?? `${UBRAND_MAP[ref].name} ${mySize} ≈ ${UBRAND_MAP[selected.brandId].name} ${selected.t.best.size}.`}
                  </p>
                </div>
                <StatusBadge status={selected.t.dataStatus} compact />
              </div>

              {products.length === 0 ? (
                <p className="mt-5 text-sm text-muted">
                  No sample {categoryLabel(cat).toLowerCase()} from {UBRAND_MAP[selected.brandId].name} in this collection yet, but your size there would be {selected.t.best.size}.{" "}
                  <Link href={`/explore?brand=${selected.brandId}`} className="font-semibold text-accent underline-offset-4 hover:underline">See all {UBRAND_MAP[selected.brandId].name} products</Link>
                </p>
              ) : (
                <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {products.map((p) => {
                    const has = p.availableSizes.includes(selected.t.best.size);
                    const alt = selected.t.alternative?.size;
                    const buy = has ? selected.t.best.size : alt && p.availableSizes.includes(alt) ? alt : null;
                    return (
                      <li key={p.id} className="card-flat flex gap-4 p-3">
                        <GarmentArt category={p.category} color={p.colorHex} className="h-24 w-24 shrink-0" />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <p className="truncate text-sm font-bold">{p.name}</p>
                          <p className="text-xs text-muted">{p.colorName} · {p.fitType} fit · ₹{p.price.toLocaleString("en-IN")}</p>
                          <p className="mt-1 text-xs font-semibold text-accent-strong">{buy ? `Buy size ${buy}` : `Size ${selected.t.best.size} not in this style`}</p>
                          <Link href={`/shop/${p.slug}`} className="btn-primary btn-sm mt-auto self-start"><ShoppingBag size={13} /> Buy this size <ArrowRight size={13} /></Link>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="mt-4 text-xs text-muted">Product pages show a measurement-based check for your own body. Sample demo data; no checkout is connected.</p>
            </div>
          ) : (
            <p className="text-center text-sm text-muted">Tap any brand above to see what to buy there.</p>
          )}
        </div>
      </div>
    </section>
  );
}
