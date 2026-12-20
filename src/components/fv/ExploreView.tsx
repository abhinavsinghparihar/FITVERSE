"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PRODUCTS } from "@/data/universal/catalog";
import { UBRANDS } from "@/data/universal/brands";
import { rankProducts, type RankedProduct } from "@/lib/universal/engine";
import { CATEGORY_IDS, SEGMENTS, SEGMENT_CATEGORIES, SEGMENT_LABELS, categoryLabel, type CategoryId, type Segment } from "@/lib/universal/types";
import { useFamily } from "./FamilyProvider";
import { MemberSwitcher } from "./MemberSwitcher";
import { ProductTile } from "./ProductTile";
import { Select } from "./Select";
import { PageHeader } from "./ui";

const PAGE = 24;

export function ExploreView() {
  const params = useSearchParams();
  const { hydrated, active, activeData, isSaved, toggleSaved } = useFamily();
  const [segment, setSegment] = useState<Segment | "all">("all");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [brand, setBrand] = useState("all");
  const [sort, setSort] = useState<"fit" | "price-low" | "price-high">("fit");
  const [mySize, setMySize] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [initialised, setInitialised] = useState(false);

  useEffect(() => {
    if (!hydrated || initialised) return;
    const s = params.get("segment");
    const c = params.get("category");
    const b = params.get("brand");
    if (s && (SEGMENTS as readonly string[]).includes(s)) setSegment(s as Segment);
    else if (active) setSegment(active.segment);
    if (c && (CATEGORY_IDS as readonly string[]).includes(c)) setCategory(c as CategoryId);
    if (b && UBRANDS.some((x) => x.id === b)) setBrand(b);
    setInitialised(true);
  }, [hydrated, initialised, params, active]);

  const categories = segment === "all" ? CATEGORY_IDS : SEGMENT_CATEGORIES[segment];

  const rows: RankedProduct[] = useMemo(() => {
    const filtered = PRODUCTS.filter((p) => (segment === "all" || p.segment === segment) && (category === "all" || p.category === category) && (brand === "all" || p.brandId === brand));
    const ranked: RankedProduct[] = active
      ? rankProducts(active, filtered, activeData.feedback)
      : filtered.map((product) => ({ product, result: { available: false as const, productId: product.id, reason: "", needs: [], verification: { status: product.verificationStatus, label: "", source: product.measurementSource, lastVerifiedAt: product.lastVerifiedAt, lastCheckedAt: product.lastCheckedAt } } }));
    let out = mySize ? ranked.filter((r) => r.result.available && r.result.fitScore >= 70) : ranked;
    if (sort === "price-low") out = [...out].sort((a, b) => a.product.price - b.product.price);
    if (sort === "price-high") out = [...out].sort((a, b) => b.product.price - a.product.price);
    return out;
  }, [segment, category, brand, sort, mySize, active, activeData.feedback]);

  return (
    <div className="pb-24">
      <PageHeader eyebrow="Explore" title="Products, sorted by" accent="how well they fit you.">
        Browse sample products from supported brands. With a Fit Passport, each product shows your recommended size and a compatibility score.
      </PageHeader>
      <div className="section-shell mt-8">
        <MemberSwitcher />
        {!active && hydrated ? (
          <p className="mt-4 rounded-2xl border border-border bg-white p-4 text-sm text-muted">
            <Link href="/passport" className="font-semibold text-accent underline-offset-4 hover:underline">Create your Fit Passport</Link> to see sizes and compatibility on every product.
          </p>
        ) : null}

        <div className="card mt-6 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <Select label="Collection" value={segment} onChange={(v) => { setSegment(v as Segment | "all"); setCategory("all"); setLimit(PAGE); }}>
            <option value="all">All collections</option>
            {SEGMENTS.map((s) => <option key={s} value={s}>{SEGMENT_LABELS[s]}</option>)}
          </Select>
          <Select label="Category" value={category} onChange={(v) => { setCategory(v as CategoryId | "all"); setLimit(PAGE); }}>
            <option value="all">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
          </Select>
          <Select label="Brand" value={brand} onChange={(v) => { setBrand(v); setLimit(PAGE); }}>
            <option value="all">All brands</option>
            {UBRANDS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
          <Select label="Sort by" value={sort} onChange={(v) => setSort(v as typeof sort)}>
            <option value="fit">Best fit for me</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </Select>
          <label className="flex items-end gap-2 pb-3 text-sm font-medium">
            <input type="checkbox" checked={mySize} onChange={(e) => { setMySize(e.target.checked); setLimit(PAGE); }} disabled={!active} className="h-4 w-4 accent-[var(--accent)]" />
            Only good matches (70+)
          </label>
        </div>

        <p className="mt-5 text-sm text-muted">{rows.length} products · all garment data is sample demo data unless marked otherwise.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.slice(0, limit).map((r) => (
            <ProductTile key={r.product.id} product={r.product} result={active ? r.result : null} saved={isSaved(r.product.id)} onToggleSave={active ? () => toggleSaved(r.product.id) : undefined} />
          ))}
        </div>
        {rows.length === 0 ? <p className="mt-8 text-center text-muted">No products match these filters. Try widening them.</p> : null}
        {rows.length > limit ? (
          <div className="mt-8 text-center">
            <button type="button" className="btn-secondary" onClick={() => setLimit((l) => l + PAGE)}>Show more</button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
