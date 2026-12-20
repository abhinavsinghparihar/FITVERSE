"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Info } from "lucide-react";
import { BRANDS } from "@/data/brands";
import { PRODUCTS } from "@/data/products";
import { recommendSize } from "@/lib/engine";
import type { Category, FitMemoryEntry, FitProfile } from "@/lib/types";
import { cn, titleCase } from "@/lib/utils";
import { BrandMark } from "@/components/ui/BrandMark";

interface BrandFitTableProps {
  profile: FitProfile;
  fitMemory?: FitMemoryEntry[];
  categories?: Category[];
  title?: string;
  className?: string;
  showFooterLink?: boolean;
}

/**
 * Reusable, live brand comparison table. Every number is calculated by the
 * Universal Size Engine for the supplied profile; nothing is pre-baked.
 */
export function BrandFitTable({
  profile,
  fitMemory = [],
  categories = ["T-Shirts", "Shirts", "Jeans"],
  title = "Recommended size by brand",
  className,
  showFooterLink = true,
}: BrandFitTableProps) {
  const [category, setCategory] = useState<Category>(categories[0] ?? "T-Shirts");

  const rows = useMemo(() => {
    return BRANDS.map((brand) => {
      const product = PRODUCTS.find((item) => item.brandId === brand.id && item.category === category);
      const recommendation = product ? recommendSize(profile, product, fitMemory) : null;
      return { brand, product, recommendation };
    });
  }, [category, profile, fitMemory]);

  const hasLowCoverage = rows.some(
    (row) => row.recommendation?.available && row.recommendation.dataCoverage < 70,
  );

  return (
    <div className={cn("card overflow-hidden", className)}>
      <div className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="label-xs">One profile · same category</p>
          <p className="mt-1 text-[15px] font-semibold tracking-[-0.01em] text-foreground">{title}</p>
        </div>
        <div
          role="tablist"
          aria-label="Choose a category"
          className="flex w-fit flex-wrap gap-1 rounded-full border border-black/10 bg-background p-1"
        >
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={category === item}
              onClick={() => setCategory(item)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-300",
                category === item
                  ? "bg-foreground text-background shadow-sm"
                  : "text-muted hover:text-foreground",
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="hidden grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,0.8fr)_64px] gap-4 border-b border-border px-5 py-3 sm:grid">
        <span className="label-xs">Brand / demo product</span>
        <span className="label-xs">Your size</span>
        <span className="label-xs">Alternative</span>
        <span className="label-xs text-right">Confidence</span>
      </div>

      <div>
        {rows.map(({ brand, product, recommendation }) => {
          const available = recommendation?.available ? recommendation : null;
          return (
            <div
              key={brand.id}
              className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 last:border-b-0 sm:grid sm:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,0.8fr)_64px]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <BrandMark monogram={brand.monogram} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold tracking-[-0.01em] text-foreground">{brand.name}</p>
                  <p className="truncate text-[11px] text-muted">
                    {product ? `${product.name} · ${titleCase(product.fitType)} fit` : "No demo product"}
                  </p>
                </div>
              </div>

              <div className="text-right sm:text-left">
                <p className="label-xs sm:hidden">Size</p>
                <p className="text-[24px] font-bold leading-none tracking-[-0.05em] text-foreground">
                  {available ? available.recommendedSize : "—"}
                </p>
              </div>

              <div className="hidden sm:block">
                <p className="text-sm text-muted">{available?.alternativeSize ?? "—"}</p>
                {available?.betweenSizes ? (
                  <p className="mt-0.5 text-[10px] text-accent">Between sizes</p>
                ) : null}
              </div>

              <div className="text-right">
                <p className="text-sm font-medium tabular-nums text-foreground">
                  {available ? `${available.confidence}%` : "—"}
                </p>
                <div className="ml-auto mt-1.5 h-1 w-12 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${available?.confidence ?? 0}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 border-t border-border bg-background/60 px-5 py-4 text-[11px] leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between">
        <p className="flex max-w-xl items-start gap-2">
          <Info size={13} className="mt-0.5 shrink-0 text-muted" />
          <span>
            {fitMemory.length > 0 ? "Fit Memory is applied to these matches. " : ""}
            Demo estimate only: sample garment charts, not official brand measurements.
            {hasLowCoverage
              ? " One or more bottom sizes are waist-led because the sample profile has no hip or inseam."
              : ""}
          </span>
        </p>
        {showFooterLink ? (
          <Link href="/compare" className="link-underline shrink-0 self-start text-xs sm:self-auto">
            Open Size Translator
            <ArrowUpRight size={13} />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
