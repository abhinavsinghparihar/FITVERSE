"use client";

import { useMemo, useState } from "react";
import { Shirt, Sparkles } from "lucide-react";
import { BRAND_MAP } from "@/data/brands";
import { PRODUCTS } from "@/data/products";
import { recommendSize } from "@/lib/engine";
import { DEMO_PROFILE } from "@/lib/profile";
import type { Category, SizeRecommendationResult } from "@/lib/types";
import { cn, titleCase } from "@/lib/utils";
import { BrandMark } from "@/components/ui/BrandMark";

const HERO_CATEGORIES: Category[] = ["T-Shirts", "Shirts", "Jeans"];
const HERO_BRANDS = ["hm", "zara", "nike", "adidas", "levis"] as const;
type HeroBrandId = (typeof HERO_BRANDS)[number];

const NODE_LAYOUT: Record<HeroBrandId, { position: string; path: string }> = {
  hm: {
    position: "left-0 top-[34px]",
    path: "M 500 210 C 390 210 350 86 258 86",
  },
  adidas: {
    position: "left-0 bottom-[34px]",
    path: "M 500 210 C 390 210 350 334 258 334",
  },
  zara: {
    position: "right-0 top-0",
    path: "M 500 210 C 610 210 640 50 742 50",
  },
  nike: {
    position: "right-0 top-1/2 -translate-y-1/2",
    path: "M 500 210 C 610 210 640 210 742 210",
  },
  levis: {
    position: "right-0 bottom-0",
    path: "M 500 210 C 610 210 640 370 742 370",
  },
};

interface HeroNode {
  brandId: HeroBrandId;
  brandName: string;
  monogram: string;
  productName: string;
  fitLabel: string;
  recommendation: SizeRecommendationResult | null;
}

function shortReason(recommendation: SizeRecommendationResult | null): string {
  if (!recommendation) return "No demo product for this category.";
  if (!recommendation.available) return recommendation.reason;
  const parts = [
    `Size ${recommendation.recommendedSize} scores ${recommendation.fitScore}% on garment closeness, with ${recommendation.confidence}% fit confidence.`,
  ];
  if (recommendation.alternativeSize) parts.push(`Closest alternative: ${recommendation.alternativeSize}.`);
  if (recommendation.dataCoverage < 70) parts.push("Waist-led estimate: the sample passport has no hip or inseam.");
  return parts.join(" ");
}

function FitPassportCard({ compact = false }: { compact?: boolean }) {
  const stats = [
    { label: "Height", value: "167", unit: "cm" },
    { label: "Weight", value: "60", unit: "kg" },
    { label: "Chest", value: "90", unit: "cm" },
    { label: "Waist", value: "76", unit: "cm" },
    { label: "Shoulder", value: "42", unit: "cm" },
  ];

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[24px] bg-ink p-5 text-white shadow-[0_36px_80px_-30px_rgba(12,12,14,0.55)]",
        !compact && "w-[318px]",
      )}
    >
      <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-accent/35 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 dot-grid opacity-[0.08]" />
      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/55">Fit Passport</span>
          <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/80">
            Sample profile
          </span>
        </div>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="font-editorial text-[30px] leading-none text-white">One body.</p>
            <p className="mt-1 text-[15px] font-medium text-white/60">Measured once, used everywhere.</p>
          </div>
          <Shirt size={20} className="mb-1 shrink-0 text-white/35" />
        </div>

        <div className="mt-6 grid grid-cols-3 gap-x-4 gap-y-4 border-t border-white/10 pt-5">
          {stats.map((stat) => (
            <div key={stat.label}>
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">{stat.label}</p>
              <p className="mt-1 text-[19px] font-semibold leading-none tracking-[-0.03em] text-white">
                {stat.value}
                <span className="ml-1 text-[10px] font-normal text-white/45">{stat.unit}</span>
              </p>
            </div>
          ))}
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">Prefers</p>
            <p className="mt-1.5 inline-flex rounded-full bg-accent px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
              Regular fit
            </p>
          </div>
        </div>

        {!compact ? (
          <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-[11px] text-white/50">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Stored locally in this browser
          </div>
        ) : null}
      </div>
    </div>
  );
}

function NodeCard({
  node,
  selected,
  onSelect,
  className,
}: {
  node: HeroNode;
  selected: boolean;
  onSelect: () => void;
  className?: string;
}) {
  const recommendation = node.recommendation;
  const available = recommendation?.available ? recommendation : null;

  return (
    <button
      type="button"
      onMouseEnter={onSelect}
      onFocus={onSelect}
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "group/node w-full rounded-[20px] border bg-white/95 p-3.5 text-left transition-all duration-300 ease-out sm:p-4",
        selected
          ? "border-accent/60 shadow-[0_22px_55px_-26px_rgba(76,61,245,0.65)]"
          : "border-black/[0.08] shadow-[0_14px_40px_-30px_rgba(10,10,10,0.35)] hover:border-black/20",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandMark monogram={node.monogram} size="sm" tone={selected ? "accent" : "light"} />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold leading-tight tracking-[-0.01em] text-foreground">
              {node.brandName}
            </p>
            <p className="truncate text-[10px] text-muted">{node.fitLabel} fit</p>
          </div>
        </div>
        <span
          className={cn(
            "h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-300",
            selected ? "bg-accent" : "bg-black/15",
          )}
        />
      </div>

      <div className="mt-3.5 flex items-end justify-between gap-2">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">Your size</p>
          <p className="mt-0.5 text-[32px] font-black leading-none tracking-[-0.06em] text-foreground">
            {available ? available.recommendedSize : "—"}
          </p>
        </div>
        <div className="pb-0.5 text-right">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">Confidence</p>
          <p className="mt-0.5 text-sm font-semibold tabular-nums tracking-[-0.02em] text-foreground">
            {available ? `${available.confidence}%` : "—"}
          </p>
        </div>
      </div>

      <div className="mt-3 h-[3px] overflow-hidden rounded-full bg-secondary">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            selected ? "bg-accent" : "bg-foreground/30",
          )}
          style={{ width: available ? `${available.confidence}%` : "0%" }}
        />
      </div>
    </button>
  );
}

export function HeroFitVisual() {
  const [category, setCategory] = useState<Category>("T-Shirts");
  const [selectedBrand, setSelectedBrand] = useState<HeroBrandId>("hm");

  const nodes = useMemo<HeroNode[]>(() => {
    return HERO_BRANDS.map((brandId) => {
      const brand = BRAND_MAP[brandId];
      const product = PRODUCTS.find((item) => item.brandId === brandId && item.category === category) ?? null;
      const recommendation = product ? recommendSize(DEMO_PROFILE, product, []) : null;
      return {
        brandId,
        brandName: brand?.name ?? brandId,
        monogram: brand?.monogram ?? brandId.slice(0, 2).toUpperCase(),
        productName: product?.name ?? "",
        fitLabel: product ? titleCase(product.fitType) : "Regular",
        recommendation,
      };
    });
  }, [category]);

  const selectedNode = nodes.find((node) => node.brandId === selectedBrand) ?? nodes[0];

  return (
    <div className="card overflow-hidden p-2.5 sm:p-3 lg:p-4">
      <div className="flex flex-col gap-4 px-2 pb-4 pt-2 sm:flex-row sm:items-center sm:justify-between sm:px-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Sparkles size={15} />
          </span>
          <div>
            <p className="label-xs">Live fit map</p>
            <p className="mt-0.5 text-sm font-medium tracking-[-0.01em] text-foreground">
              One sample passport, connected to five brands
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Choose a category for the fit map"
          className="flex w-fit flex-wrap gap-1 rounded-full border border-black/10 bg-background p-1"
        >
          {HERO_CATEGORIES.map((item) => (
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

      <div className="relative overflow-hidden rounded-[24px] border border-black/[0.05] bg-secondary/65 p-4 sm:p-5">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" />

        {/* Desktop: passport in the centre with live connections to five brand nodes. */}
        <div className="relative hidden h-[420px] lg:block">
          <svg
            viewBox="0 0 1000 420"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          >
            {nodes.map((node) => {
              const active = node.brandId === selectedBrand;
              const layout = NODE_LAYOUT[node.brandId];
              return (
                <path
                  key={node.brandId}
                  d={layout.path}
                  fill="none"
                  stroke={active ? "#4c3df5" : "rgba(10,10,10,0.16)"}
                  strokeWidth={active ? 2.2 : 1.4}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  className={active ? "connection-live" : undefined}
                />
              );
            })}
          </svg>

          <div className="absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2">
            <FitPassportCard />
          </div>

          {nodes.map((node) => (
            <div key={node.brandId} className={cn("absolute z-20 w-[196px] xl:w-[206px]", NODE_LAYOUT[node.brandId].position)}>
              <NodeCard
                node={node}
                selected={node.brandId === selectedBrand}
                onSelect={() => setSelectedBrand(node.brandId)}
              />
            </div>
          ))}
        </div>

        {/* Mobile and tablet: stacked passport and brand grid. */}
        <div className="relative lg:hidden">
          <FitPassportCard compact />
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {nodes.map((node) => (
              <NodeCard
                key={node.brandId}
                node={node}
                selected={node.brandId === selectedBrand}
                onSelect={() => setSelectedBrand(node.brandId)}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 px-2 pb-2 pt-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:px-3">
        <p aria-live="polite" className="max-w-3xl text-xs leading-relaxed text-muted">
          <span className="font-semibold text-foreground">
            {selectedNode.brandName} · {selectedNode.productName}
          </span>
          <span className="mx-1.5 text-black/20">/</span>
          {shortReason(selectedNode.recommendation)}
        </p>
        <span className="w-fit shrink-0 rounded-full border border-black/10 bg-background px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
          Sample data, calculated live
        </span>
      </div>
    </div>
  );
}
