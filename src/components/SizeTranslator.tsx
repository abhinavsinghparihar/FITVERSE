"use client";

import { useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Info, Layers } from "lucide-react";
import { BRANDS, buildBrandBaseSpec, getBrand, getBrandSizes } from "@/data/brands";
import { DIMENSION_LABELS } from "@/lib/engine";
import { translateSize, type TranslationDifference } from "@/lib/translator";
import { CATEGORIES, isTopCategory, type Category, type Dimension } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { BrandChartDatum } from "@/components/BrandComparisonChart";

const BrandComparisonChart = dynamic(() => import("@/components/BrandComparisonChart"), {
  ssr: false,
  loading: () => <div className="h-[260px] w-full animate-pulse rounded-2xl bg-background sm:h-[280px]" />,
});

function SelectControl({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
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

function pickSize(brandId: string, category: Category, current: string): string {
  const sizes = getBrandSizes(brandId, category);
  if (sizes.includes(current)) return current;
  const preferred = isTopCategory(category) ? "M" : "30";
  return sizes.includes(preferred) ? preferred : sizes[0] ?? "";
}

function verdictLabel(verdict: "close" | "approximate" | "loose"): string {
  if (verdict === "close") return "Close equivalent";
  if (verdict === "approximate") return "Approximate equivalent";
  return "Loose match";
}

function differenceCopy(diff: TranslationDifference, sourceName: string, targetName: string): string {
  if (diff.direction === "same") return `${sourceName} and ${targetName} list the same ${diff.label.toLowerCase()} measurement in this demo chart.`;
  return `${targetName}'s ${diff.label.toLowerCase()} is ${Math.abs(diff.deltaCm)} cm ${diff.direction} than ${sourceName}'s.`;
}

export function SizeTranslator() {
  const [category, setCategory] = useState<Category>("T-Shirts");
  const [sourceBrandId, setSourceBrandId] = useState("hm");
  const [targetBrandId, setTargetBrandId] = useState("zara");
  const [sourceSize, setSourceSize] = useState("M");

  const isTop = isTopCategory(category);
  const sourceSizes = getBrandSizes(sourceBrandId, category);

  const result = useMemo(
    () => translateSize({ sourceBrandId, targetBrandId, category, size: sourceSize }),
    [sourceBrandId, targetBrandId, category, sourceSize],
  );

  const primaryDimension: Dimension = isTop ? "chest" : "waist";
  const metricLabel = `${DIMENSION_LABELS[primaryDimension]} (cm)`;

  const chartData = useMemo<BrandChartDatum[]>(() => {
    const entries: BrandChartDatum[] = [];
    for (const brand of BRANDS) {
      const spec = buildBrandBaseSpec(brand.id, category, sourceSize);
      const value = spec?.[primaryDimension];
      if (typeof value !== "number") continue;
      entries.push({
        brand: brand.name.length > 7 ? brand.monogram : brand.name,
        fullName: brand.name,
        value,
        fill: brand.id === targetBrandId ? "#4c3df5" : brand.id === sourceBrandId ? "#0a0a0a" : "#d6d1c8",
      });
    }
    return entries;
  }, [category, sourceSize, primaryDimension, sourceBrandId, targetBrandId]);

  const domain = useMemo<[number, number]>(() => {
    if (chartData.length === 0) return [0, 10];
    const values = chartData.map((entry) => entry.value);
    return [Math.floor(Math.min(...values) - 6), Math.ceil(Math.max(...values) + 6)];
  }, [chartData]);

  const handleCategoryChange = (nextCategory: Category) => {
    setCategory(nextCategory);
    setSourceSize((current) => pickSize(sourceBrandId, nextCategory, current));
  };

  const handleSourceChange = (nextBrandId: string) => {
    if (!getBrand(nextBrandId)) return;
    setSourceBrandId(nextBrandId);
    setSourceSize((current) => pickSize(nextBrandId, category, current));
    if (targetBrandId === nextBrandId) {
      const replacement = BRANDS.find((brand) => brand.id !== nextBrandId);
      if (replacement) setTargetBrandId(replacement.id);
    }
  };

  return (
    <section className="relative isolate overflow-hidden pb-20 pt-28 sm:pt-32 lg:pb-28 lg:pt-36">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="soft-grid absolute inset-0 opacity-45 [mask-image:linear-gradient(to_bottom,black,transparent_58%)]" />
        <div className="absolute -right-36 top-12 h-[460px] w-[460px] rounded-full bg-accent-soft/75 blur-[130px]" />
      </div>

      <div className="section-shell">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow">Size Translator</p>
            <h1 className="display mt-5 text-balance text-[clamp(2.7rem,5.9vw,5.6rem)]">
              Sizes don&apos;t travel well.
              <br />
              <span className="font-editorial font-normal text-accent">Measurements do.</span>
            </h1>
          </div>
          <div className="lg:col-span-4">
            <p className="max-w-md text-[15px] leading-relaxed text-muted lg:ml-auto">
              Compare a size label in one brand with every label in another. FITVERSE shows the garment measurement differences and how close the equivalent really is.
            </p>
          </div>
        </div>

        <div className="card mt-9 p-4 sm:p-6">
          <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-3">
              <SelectControl label="Category" value={category} onChange={(value) => handleCategoryChange(value as Category)}>
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </SelectControl>
            </div>

            <div className="lg:col-span-3">
              <SelectControl label="From brand" value={sourceBrandId} onChange={handleSourceChange}>
                {BRANDS.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </SelectControl>
            </div>

            <div className="lg:col-span-2">
              <SelectControl label="Source size" value={sourceSize} onChange={setSourceSize}>
                {sourceSizes.map((size) => (
                  <option key={size} value={size}>
                    {isTop ? `Size ${size}` : `Waist ${size}`}
                  </option>
                ))}
              </SelectControl>
            </div>

            <div className="hidden items-center justify-center pb-2 lg:col-span-1 lg:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-background text-foreground">
                <ArrowRight size={16} />
              </span>
            </div>

            <div className="lg:col-span-3">
              <SelectControl label="To brand" value={targetBrandId} onChange={setTargetBrandId}>
                {BRANDS.filter((brand) => brand.id !== sourceBrandId).map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </SelectControl>
            </div>
          </div>
          <p className="mt-4 flex items-start gap-2 border-t border-border pt-4 text-[11px] leading-relaxed text-muted">
            <Info size={13} className="mt-0.5 shrink-0" />
            Translations use each brand&apos;s demo regular-fit base chart for this category. Product-level cuts (slim, relaxed, oversized) are compared on the product page instead.
          </p>
        </div>

        {result.available ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8">
              <div className="card p-5 sm:p-7 lg:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="label-xs">Estimated size equivalent</p>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold",
                      result.verdict === "close"
                        ? "border-accent/20 bg-accent-soft text-accent-strong"
                        : result.verdict === "approximate"
                          ? "border-amber-500/20 bg-amber-50 text-amber-800"
                          : "border-black/10 bg-background text-muted",
                    )}
                  >
                    <Layers size={12} />
                    {verdictLabel(result.verdict)}
                  </span>
                </div>

                <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <h2 className="max-w-2xl text-balance text-[clamp(2rem,4.2vw,3.5rem)] font-black leading-[0.98] tracking-[-0.05em] text-foreground">
                    {result.headline}
                  </h2>
                  <div className="shrink-0 rounded-[20px] bg-background px-4 py-3 sm:text-right">
                    <p className="label-xs">Label compatibility</p>
                    <p className="mt-1 text-[40px] font-bold leading-none tracking-[-0.055em] text-foreground">
                      {result.match.compatibility}%
                    </p>
                  </div>
                </div>

                <div className="mt-7 grid gap-3 sm:grid-cols-3">
                  {result.match.differences.map((diff) => (
                    <div key={diff.dimension} className="rounded-[18px] border border-border bg-white p-4">
                      <p className="label-xs">{diff.label}</p>
                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-[23px] font-bold leading-none tabular-nums tracking-[-0.04em] text-foreground">
                          {diff.sourceCm}
                        </span>
                        <ArrowRight size={13} className="text-muted" />
                        <span className="text-[23px] font-bold leading-none tabular-nums tracking-[-0.04em] text-accent-strong">
                          {diff.targetCm}
                        </span>
                        <span className="text-[10px] text-muted">cm</span>
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-muted">
                        {differenceCopy(diff, result.sourceBrand.name, result.targetBrand.name)}
                      </p>
                    </div>
                  ))}
                </div>

                {result.alternative ? (
                  <p className="mt-4 text-xs leading-relaxed text-muted">
                    Next closest in {result.targetBrand.name}:{" "}
                    <span className="font-semibold text-foreground">{result.alternative.size}</span> at{" "}
                    {result.alternative.compatibility}% label compatibility.
                  </p>
                ) : null}

                <div className="mt-6 rounded-[20px] border border-border bg-background p-4 sm:p-5">
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="label-xs">Across {BRANDS.length} brands</p>
                      <p className="mt-1 text-sm font-semibold tracking-[-0.01em] text-foreground">
                        {DIMENSION_LABELS[primaryDimension]} for {category.toLowerCase()} · {isTop ? "size" : "waist"} {sourceSize}
                      </p>
                    </div>
                    <span className="text-[10px] text-muted">Centimetres · demo base charts</span>
                  </div>

                  <div className="mt-3">
                    <BrandComparisonChart data={chartData} metricLabel={metricLabel} domain={domain} />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-[10px] text-muted">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-foreground" />
                      From: {result.sourceBrand.name}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-accent" />
                      Closest: {result.targetBrand.name}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#d6d1c8]" />
                      Other demo brands
                    </span>
                    <span className="ml-auto">Brands without this size label are omitted.</span>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-800">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    Demo estimate
                  </span>
                  <span className="text-[11px] text-muted">Sample base charts, not official brand measurements.</span>
                </div>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-4">
              <div className="card-flat bg-white/70 p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-accent">
                    <Info size={15} />
                  </span>
                  <p className="text-sm font-semibold tracking-[-0.01em] text-foreground">Labels are not universal</p>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted">{result.note}</p>
                <ul className="mt-4 space-y-2.5 border-t border-border pt-4 text-xs leading-relaxed text-muted">
                  <li>
                    <span className="font-semibold text-foreground">Same label ≠ same fit.</span> H&amp;M {result.sourceSize} and {result.targetBrand.name} {result.match.size} differ in at least one garment measurement in this demo.
                  </li>
                  <li>
                    <span className="font-semibold text-foreground">Product cut changes the answer.</span> A slim or oversized product can move you up or down a size inside the same brand.
                  </li>
                  <li>
                    <span className="font-semibold text-foreground">Your body is the tie-breaker.</span> Use a Fit Passport to get a personal recommendation instead of a label-to-label guess.
                  </li>
                </ul>
              </div>

              <div className="relative isolate overflow-hidden rounded-[24px] bg-ink p-6 text-white">
                <div className="pointer-events-none absolute -right-16 -top-20 -z-10 h-48 w-48 rounded-full bg-accent/50 blur-3xl" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">Personal fit, not labels</p>
                <h3 className="mt-3 text-[26px] font-black leading-[1.02] tracking-[-0.04em] text-white">
                  Your measurements give a better answer than any letter.
                </h3>
                <p className="mt-3 text-xs leading-relaxed text-white/60">
                  Build a Fit Passport once and every product page turns into your personal size check.
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <Link href="/passport" className="btn bg-white px-5 py-3 text-xs font-semibold text-ink hover:bg-accent-soft">
                    Build my Fit Passport
                    <ArrowUpRight size={14} />
                  </Link>
                  <Link href="/discover" className="link-underline self-start text-xs text-white/75">
                    Try Reverse Fit Finder
                    <ArrowUpRight size={12} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="card mt-6 flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-700">
              <Info size={18} />
            </span>
            <h2 className="mt-4 text-[24px] font-bold tracking-[-0.03em] text-foreground">This translation is not available.</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{result.reason}</p>
          </div>
        )}
      </div>
    </section>
  );
}
