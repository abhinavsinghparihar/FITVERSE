"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Info, RotateCcw, Search, SearchX, SlidersHorizontal, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { useFitverse } from "@/components/providers/FitverseProvider";
import { BRANDS } from "@/data/brands";
import {
  COLOR_OPTIONS,
  DEFAULT_FILTERS,
  EXAMPLE_QUERIES,
  LENGTH_OPTIONS,
  MATERIAL_OPTIONS,
  PRICE_CEILING,
  SHOULDER_OPTIONS,
  parseFitQuery,
  rankProductsByFit,
  type DiscoverFilters,
} from "@/lib/search";
import { ALPHA_SIZES, CATEGORIES, FIT_PREFERENCES, NUMERIC_SIZES } from "@/lib/types";
import { FIT_LABELS } from "@/lib/profile";
import { cn, formatPrice } from "@/lib/utils";

function SelectControl({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="label-xs">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="select-base mt-2">
        {children}
      </select>
    </label>
  );
}

export function ReverseFitFinder() {
  const { hydrated, activeProfile, isDemo, workspace, enterDemo } = useFitverse();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<DiscoverFilters>(DEFAULT_FILTERS);
  const [detected, setDetected] = useState<string[]>([]);
  const [lastQuery, setLastQuery] = useState("");

  const ranked = useMemo(
    () => rankProductsByFit(filters, activeProfile, workspace.fitMemory),
    [filters, activeProfile, workspace.fitMemory],
  );

  const hasManualFilters = useMemo(() => {
    return (Object.keys(DEFAULT_FILTERS) as Array<keyof DiscoverFilters>).some((key) => filters[key] !== DEFAULT_FILTERS[key]);
  }, [filters]);

  const runQuery = (raw: string) => {
    const trimmed = raw.trim();
    setQuery(raw);
    if (!trimmed) {
      setDetected([]);
      setLastQuery("");
      return;
    }
    const parsed = parseFitQuery(trimmed, DEFAULT_FILTERS);
    setFilters(parsed.filters);
    setDetected(parsed.detected);
    setLastQuery(trimmed);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (query.trim()) runQuery(query);
    else {
      setDetected([]);
      setLastQuery("");
    }
  };

  const updateFilter = <K extends keyof DiscoverFilters>(key: K, value: DiscoverFilters[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setDetected([]);
    setLastQuery("");
  };

  const resetAll = () => {
    setQuery("");
    setFilters(DEFAULT_FILTERS);
    setDetected([]);
    setLastQuery("");
  };

  const resetFiltersOnly = () => {
    setFilters(DEFAULT_FILTERS);
    setDetected([]);
    setLastQuery("");
    setQuery("");
  };

  const allSizes = [...ALPHA_SIZES, ...NUMERIC_SIZES];

  return (
    <section className="relative isolate overflow-hidden pb-20 pt-28 sm:pt-32 lg:pb-28 lg:pt-36">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="soft-grid absolute inset-0 opacity-45 [mask-image:linear-gradient(to_bottom,black,transparent_58%)]" />
        <div className="absolute -right-36 top-10 h-[460px] w-[460px] rounded-full bg-accent-soft/75 blur-[130px]" />
      </div>

      <div className="section-shell">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-3">
              <p className="eyebrow">Reverse Fit Finder</p>
              {hydrated && isDemo ? <span className="chip-accent text-[10px]">Sample profile active</span> : null}
              {hydrated && activeProfile && !isDemo ? <span className="chip text-[10px]">Your Fit Passport active</span> : null}
            </div>
            <h1 className="display mt-5 text-balance text-[clamp(2.8rem,6.1vw,5.9rem)]">
              Describe the fit.
              <br />
              <span className="font-editorial font-normal text-accent">We&apos;ll find the garment.</span>
            </h1>
          </div>
          <div className="lg:col-span-4">
            <p className="max-w-md text-[15px] leading-relaxed text-muted lg:ml-auto">
              Say what you want in your own words — colour, cut, shoulder, length, budget. FITVERSE turns it into filters, then ranks matching demo products by how well they fit you.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card mt-9 p-2 sm:p-2.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <label htmlFor="fit-query" className="sr-only">
                Describe the fit you want
              </label>
              <input
                id="fit-query"
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="e.g. black oversized T-shirts with relaxed shoulders, under ₹1,500"
                className="w-full rounded-[20px] border-0 bg-background py-4 pl-11 pr-4 text-[15px] text-foreground placeholder:text-muted/65 focus:outline-none focus:ring-2 focus:ring-accent/35"
              />
            </div>
            <button type="submit" className="btn-primary shrink-0 px-7 py-4">
              Find my fit
              <ArrowRight size={16} />
            </button>
          </div>
        </form>

        <div className="mt-4 flex flex-wrap items-start gap-2">
          <span className="label-xs flex h-7 items-center">Try a search</span>
          {EXAMPLE_QUERIES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => runQuery(example)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-left text-[11px] leading-snug transition-all duration-300",
                query === example
                  ? "border-accent/40 bg-accent-soft text-accent-strong"
                  : "border-black/10 bg-white/60 text-muted hover:border-accent/30 hover:text-foreground",
              )}
            >
              {example}
            </button>
          ))}
        </div>

        {detected.length > 0 ? (
          <div className="mt-5 flex flex-wrap items-center gap-2 rounded-[18px] border border-accent/15 bg-accent-soft/45 px-4 py-3">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-strong">
              <Sparkles size={13} />
              Understood as
            </span>
            {detected.map((item) => (
              <span key={item} className="inline-flex items-center gap-1 rounded-full border border-accent/15 bg-white/70 px-2.5 py-1 text-[11px] font-medium text-accent-strong">
                <Check size={11} strokeWidth={2.4} />
                {item}
              </span>
            ))}
            <button type="button" onClick={resetAll} className="ml-auto text-[11px] font-medium text-accent-strong underline underline-offset-4">
              Clear query
            </button>
          </div>
        ) : lastQuery ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-[18px] border border-border bg-white/60 px-4 py-3 text-xs leading-relaxed text-muted">
            <Info size={14} className="mt-0.5 shrink-0" />
            No structured filters were detected in that sentence. Showing all demo products with the current controls. Try a category, colour, fit, fabric or budget.
          </div>
        ) : null}

        <div className="card-flat mt-6 bg-white/70 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={15} className="text-muted" />
              <p className="text-sm font-semibold tracking-[-0.01em] text-foreground">Refine the search</p>
            </div>
            <button
              type="button"
              onClick={resetFiltersOnly}
              disabled={!hasManualFilters && !lastQuery && !query}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted transition-colors hover:text-foreground disabled:opacity-35"
            >
              <RotateCcw size={12} />
              Reset filters
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4 md:grid-cols-4">
            <SelectControl label="Brand" value={filters.brandId} onChange={(value) => updateFilter("brandId", value)}>
              <option value="all">All brands</option>
              {BRANDS.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </SelectControl>

            <SelectControl
              label="Category"
              value={filters.category}
              onChange={(value) => updateFilter("category", value as DiscoverFilters["category"])}
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </SelectControl>

            <SelectControl
              label="Colour"
              value={filters.colorFamily}
              onChange={(value) => updateFilter("colorFamily", value as DiscoverFilters["colorFamily"])}
            >
              <option value="all">All colours</option>
              {COLOR_OPTIONS.map((color) => (
                <option key={color} value={color}>
                  {color}
                </option>
              ))}
            </SelectControl>

            <SelectControl
              label="Fit preference"
              value={filters.fitType}
              onChange={(value) => updateFilter("fitType", value as DiscoverFilters["fitType"])}
            >
              <option value="all">All fits</option>
              {FIT_PREFERENCES.map((fit) => (
                <option key={fit} value={fit}>
                  {FIT_LABELS[fit]}
                </option>
              ))}
            </SelectControl>

            <SelectControl label="Size available" value={filters.size} onChange={(value) => updateFilter("size", value)}>
              <option value="all">Any size</option>
              {allSizes.map((size) => (
                <option key={size} value={size}>
                  Size {size}
                </option>
              ))}
            </SelectControl>

            <SelectControl
              label="Material"
              value={filters.materialFamily}
              onChange={(value) => updateFilter("materialFamily", value as DiscoverFilters["materialFamily"])}
            >
              <option value="all">All materials</option>
              {MATERIAL_OPTIONS.map((material) => (
                <option key={material} value={material}>
                  {material}
                </option>
              ))}
            </SelectControl>

            <SelectControl
              label="Shoulder detail"
              value={filters.shoulderFit}
              onChange={(value) => updateFilter("shoulderFit", value as DiscoverFilters["shoulderFit"])}
            >
              <option value="all">Any shoulder</option>
              {SHOULDER_OPTIONS.map((shoulder) => (
                <option key={shoulder} value={shoulder}>
                  {shoulder}
                </option>
              ))}
            </SelectControl>

            <SelectControl
              label="Length detail"
              value={filters.lengthFit}
              onChange={(value) => updateFilter("lengthFit", value as DiscoverFilters["lengthFit"])}
            >
              <option value="all">Any length</option>
              {LENGTH_OPTIONS.map((length) => (
                <option key={length} value={length}>
                  {length}
                </option>
              ))}
            </SelectControl>
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="max-price" className="label-xs">
                Price ceiling
              </label>
              <span className="text-xs font-semibold tabular-nums text-foreground">
                {filters.maxPrice >= PRICE_CEILING ? "Any price" : `Up to ${formatPrice(filters.maxPrice)}`}
              </span>
            </div>
            <input
              id="max-price"
              type="range"
              min={500}
              max={PRICE_CEILING}
              step={100}
              value={filters.maxPrice}
              onChange={(event) => updateFilter("maxPrice", Number(event.target.value))}
              className="mt-3 h-1.5 w-full cursor-pointer accent-[#4c3df5]"
            />
            <div className="mt-1.5 flex justify-between text-[10px] text-muted">
              <span>₹500</span>
              <span>Any price (up to ₹5,000)</span>
            </div>
          </div>
        </div>

        {hydrated && !activeProfile ? (
          <div className="mt-6 flex flex-col gap-4 rounded-[22px] border border-accent/20 bg-accent-soft/45 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-accent">
                <Sparkles size={16} />
              </span>
              <div>
                <p className="text-sm font-semibold tracking-[-0.01em] text-foreground">See your personal size on every result</p>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
                  You are browsing without a Fit Passport. Add your measurements for a private passport, or switch on the sample profile to see fit ranking and sizes right now.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link href="/passport" className="btn-primary btn-sm">
                Create passport
                <ArrowUpRight size={14} />
              </Link>
              <button type="button" onClick={enterDemo} className="btn-secondary btn-sm bg-white">
                Use sample profile
              </button>
            </div>
          </div>
        ) : null}

        <div className="mt-9 flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[26px] font-bold leading-none tracking-[-0.04em] text-foreground sm:text-[32px]">
              {ranked.length} {ranked.length === 1 ? "product" : "products"}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {activeProfile
                ? `Ranked by fit compatibility${lastQuery ? ` for “${lastQuery}”` : ""}. ${isDemo ? "Sample profile" : "Your Fit Passport"}${workspace.fitMemory.length > 0 ? ` · ${workspace.fitMemory.length} Fit Memory ${workspace.fitMemory.length === 1 ? "entry" : "entries"} applied` : ""}.`
                : "Showing all demo products by price. Add a Fit Passport to rank them by fit compatibility."}
            </p>
          </div>
          <p className="flex shrink-0 items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Demo catalogue · sample measurements
          </p>
        </div>

        {ranked.length > 0 ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {ranked.map(({ product, recommendation }) => (
              <ProductCard
                key={product.id}
                product={product}
                recommendation={activeProfile ? recommendation : null}
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center justify-center rounded-[26px] border border-dashed border-black/15 bg-white/55 px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-background text-muted">
              <SearchX size={20} />
            </span>
            <h3 className="mt-4 text-[22px] font-bold tracking-[-0.03em] text-foreground">No demo products match those filters.</h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
              The catalogue currently has 50 sample products across 10 brands. Clear a filter or try a broader description.
            </p>
            <button type="button" onClick={resetAll} className="btn-primary mt-6">
              <RotateCcw size={15} />
              Clear everything
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
