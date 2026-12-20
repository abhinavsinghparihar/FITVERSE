"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { PRODUCTS, SHOES } from "@/data/universal/catalog";
import { UBRANDS } from "@/data/universal/brands";
import { EMPTY_FILTERS, EXAMPLE_QUERIES, findProducts, findShoes, parseFitQuery, type Filters } from "@/lib/universal/finder";
import { CATEGORY_IDS, FIT_PREFS, FIT_PREF_LABELS, SEGMENTS, SEGMENT_LABELS, categoryLabel, type CategoryId, type FitPref, type Segment } from "@/lib/universal/types";
import { useFamily } from "./FamilyProvider";
import { MemberSwitcher } from "./MemberSwitcher";
import { ProductTile, ShoeTile } from "./ProductTile";
import { Select } from "./Select";
import { PageHeader } from "./ui";

const COLORS = ["black", "white", "blue", "navy", "beige", "grey", "green", "red", "pink", "brown"];
const MATERIALS = ["cotton", "denim", "fleece", "linen", "satin", "leather", "nylon", "viscose", "wool", "rayon"];
const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "28", "30", "32", "34", "36", "38"];

export function FinderView() {
  const params = useSearchParams();
  const { hydrated, active, activeData, isSaved, toggleSaved } = useFamily();
  const [text, setText] = useState("");
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [understood, setUnderstood] = useState<string[]>([]);
  const [ignored, setIgnored] = useState<string[]>([]);
  const [searched, setSearched] = useState(false);
  const [limit, setLimit] = useState(12);

  function run(query: string) {
    const parsed = parseFitQuery(query);
    setFilters(parsed.filters);
    setUnderstood(parsed.understood);
    setIgnored(parsed.ignored);
    setSearched(true);
    setLimit(12);
  }

  useEffect(() => {
    const q = params.get("q");
    if (q) {
      setText(q);
      run(q);
    }
  }, [params]);

  const clothing = useMemo(() => (searched && !filters.wantsShoes ? findProducts(active, PRODUCTS, filters, activeData.feedback) : []), [searched, filters, active, activeData.feedback]);
  const shoes = useMemo(() => (searched && filters.wantsShoes ? findShoes(active, SHOES, filters) : []), [searched, filters, active]);

  const set = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setSearched(true);
    setLimit(12);
  };

  const total = filters.wantsShoes ? shoes.length : clothing.length;

  return (
    <div className="pb-24">
      <PageHeader eyebrow="Reverse Fit Finder" title="Describe the fit." accent="We find the products.">
        Type it the way you would say it. We turn your sentence into filters and rank the matches by compatibility with your Fit Passport.
      </PageHeader>
      <div className="section-shell mt-8 space-y-6">
        <MemberSwitcher />
        <form className="card p-5" onSubmit={(e) => { e.preventDefault(); run(text); }}>
          <label htmlFor="finder-q" className="label-xs">What are you looking for?</label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input id="finder-q" className="input-base pl-11" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="Find black oversized T-shirts with relaxed shoulders and regular length" />
            </div>
            <button type="submit" className="btn-primary">Find products</button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLE_QUERIES.map((q) => (
              <button key={q} type="button" className="chip hover:border-accent/40" onClick={() => { setText(q); run(q); }}>{q}</button>
            ))}
          </div>
        </form>

        <details className="card p-5">
          <summary className="cursor-pointer text-sm font-bold">Fine-tune with filters</summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Select label="Collection" value={filters.segment ?? "all"} onChange={(v) => set({ segment: v === "all" ? undefined : (v as Segment) })}>
              <option value="all">Any</option>
              {SEGMENTS.map((s) => <option key={s} value={s}>{SEGMENT_LABELS[s]}</option>)}
            </Select>
            <Select label="Category" value={filters.category ?? "all"} onChange={(v) => set({ category: v === "all" ? undefined : (v as CategoryId), wantsShoes: false })}>
              <option value="all">Any</option>
              {CATEGORY_IDS.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
            </Select>
            <Select label="Brand" value={filters.brandIds[0] ?? "all"} onChange={(v) => set({ brandIds: v === "all" ? [] : [v] })}>
              <option value="all">Any</option>
              {UBRANDS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
            <Select label="Colour" value={filters.colors[0] ?? "all"} onChange={(v) => set({ colors: v === "all" ? [] : [v] })}>
              <option value="all">Any</option>
              {COLORS.map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
            </Select>
            <Select label="Fit" value={filters.fit ?? "all"} onChange={(v) => set({ fit: v === "all" ? undefined : (v as FitPref) })}>
              <option value="all">Any</option>
              {FIT_PREFS.map((f) => <option key={f} value={f}>{FIT_PREF_LABELS[f]}</option>)}
            </Select>
            <Select label="Material" value={filters.materials[0] ?? "all"} onChange={(v) => set({ materials: v === "all" ? [] : [v] })}>
              <option value="all">Any</option>
              {MATERIALS.map((m) => <option key={m} value={m}>{m[0].toUpperCase() + m.slice(1)}</option>)}
            </Select>
            <Select label="Size available" value={filters.size ?? "all"} onChange={(v) => set({ size: v === "all" ? undefined : v })}>
              <option value="all">Any</option>
              {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Select label="Max price" value={filters.maxPrice === undefined ? "all" : String(filters.maxPrice)} onChange={(v) => set({ maxPrice: v === "all" ? undefined : Number(v) })}>
              <option value="all">Any</option>
              {[1000, 2000, 3000, 5000, 8000].map((p) => <option key={p} value={p}>Under ₹{p.toLocaleString("en-IN")}</option>)}
            </Select>
          </div>
        </details>

        {searched ? (
          <div>
            <div className="flex flex-wrap items-center gap-2" aria-live="polite">
              <span className="text-sm font-semibold">We understood:</span>
              {understood.length === 0 ? <span className="text-sm text-muted">no specific filters, showing everything</span> : understood.map((u) => <span key={u} className="chip-accent">{u}</span>)}
              <button type="button" className="ml-auto inline-flex items-center gap-1 text-sm text-muted hover:text-foreground" onClick={() => { setFilters(EMPTY_FILTERS); setUnderstood([]); setIgnored([]); setSearched(false); setText(""); }}><X size={14} /> Clear</button>
            </div>
            {ignored.length > 0 ? <p className="mt-2 text-xs text-muted">Not used as filters: {ignored.join(", ")}</p> : null}
            {filters.fit && active ? <p className="mt-2 text-xs text-muted">Ranking uses a {filters.fit} fit target for this search instead of your saved preference.</p> : null}
            {!active && hydrated ? <p className="mt-2 text-xs text-muted">Create a Fit Passport to rank these by how well they fit you.</p> : null}
            <p className="mt-4 text-sm text-muted">{total} matches</p>

            {filters.wantsShoes ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {shoes.slice(0, limit).map((r) => <ShoeTile key={r.shoe.id} shoe={r.shoe} result={r.result} saved={isSaved(r.shoe.id)} onToggleSave={active ? () => toggleSaved(r.shoe.id) : undefined} />)}
              </div>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {clothing.slice(0, limit).map((r) => <ProductTile key={r.product.id} product={r.product} result={active ? r.result : null} reasons={r.reasons} saved={isSaved(r.product.id)} onToggleSave={active ? () => toggleSaved(r.product.id) : undefined} />)}
              </div>
            )}
            {total === 0 ? <p className="mt-8 text-center text-muted">Nothing matches all of that. Try removing a filter such as the colour or price.</p> : null}
            {total > limit ? <div className="mt-8 text-center"><button type="button" className="btn-secondary" onClick={() => setLimit((l) => l + 12)}>Show more</button></div> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
