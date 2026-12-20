"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowUpRight, Bookmark, BookmarkCheck } from "lucide-react";
import { useFitverse } from "@/components/providers/FitverseProvider";
import { BrandMark } from "@/components/ui/BrandMark";
import { RealShopBar } from "@/components/ui/RealShop";
import { ProductImage } from "@/components/ui/ProductImage";
import { BRAND_MAP } from "@/data/brands";
import { recommendSize } from "@/lib/engine";
import type { Product, SizeRecommendationResult } from "@/lib/types";
import { cn, formatPrice, titleCase } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
  /**
   * Pass a precomputed recommendation to avoid duplicate engine work (for
   * example in ranked search results). Omit it to compute from context.
   */
  recommendation?: SizeRecommendationResult | null;
}

export function ProductCard({ product, recommendation: providedRecommendation }: ProductCardProps) {
  const { hydrated, activeProfile, workspace, isSaved, toggleSaved } = useFitverse();
  const brand = BRAND_MAP[product.brandId];

  const computedRecommendation = useMemo<SizeRecommendationResult | null>(() => {
    if (providedRecommendation !== undefined) return providedRecommendation;
    if (!activeProfile) return null;
    return recommendSize(activeProfile, product, workspace.fitMemory);
  }, [providedRecommendation, activeProfile, workspace.fitMemory, product]);

  const rec = computedRecommendation;
  const saved = hydrated && isSaved(product.id);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-black/[0.07] bg-white shadow-[0_1px_0_rgba(10,10,10,0.02),0_22px_50px_-38px_rgba(10,10,10,0.25)] transition-all duration-500 ease-out hover:-translate-y-1 hover:border-black/15 hover:shadow-[0_32px_65px_-36px_rgba(10,10,10,0.32)]">
      <Link href={`/products/${product.slug}`} className="flex flex-1 flex-col">
        <div className="relative p-2.5 pb-0">
          <ProductImage product={product} />
          <div className="absolute left-5 top-5 flex flex-wrap gap-1.5 pr-12">
            <span className="rounded-full border border-black/10 bg-white/85 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-foreground/70 backdrop-blur">
              Demo data
            </span>
            {rec?.available && rec.dataCoverage < 70 ? (
              <span className="rounded-full border border-amber-500/20 bg-amber-50/90 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-amber-800 backdrop-blur">
                Waist-led
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
              <BrandMark monogram={brand?.monogram ?? product.brandId.slice(0, 2).toUpperCase()} size="xs" />
              <span className="truncate">
                {brand?.name ?? product.brandId} · {product.category}
              </span>
            </span>
            <span className="shrink-0 text-xs font-semibold tabular-nums tracking-[-0.01em] text-foreground">
              {formatPrice(product.price, product.currency)}
            </span>
          </div>

          <h3 className="mt-3 text-[18px] font-semibold leading-snug tracking-[-0.025em] text-foreground">{product.name}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            {titleCase(product.fitType)} fit · {product.colorName} · {product.material}
          </p>

          <div className="mt-auto pt-5">
            {rec ? (
              rec.available ? (
                <div className="rounded-[18px] border border-black/[0.06] bg-background p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">Your size</p>
                      <p className="mt-1 text-[30px] font-black leading-none tracking-[-0.055em] text-foreground">
                        {rec.recommendedSize}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-muted">Fit confidence</p>
                      <p className="mt-0.5 text-sm font-semibold tabular-nums tracking-[-0.02em] text-foreground">{rec.confidence}%</p>
                      <div className="ml-auto mt-1.5 h-1 w-14 overflow-hidden rounded-full bg-secondary">
                        <div className="h-full rounded-full bg-accent" style={{ width: `${rec.confidence}%` }} />
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/[0.06] pt-2.5 text-[10px] text-muted">
                    <span>Alt {rec.alternativeSize ?? "—"}</span>
                    <span className="flex items-center gap-1 font-medium text-accent">
                      View fit breakdown
                      <ArrowUpRight size={11} />
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-[18px] border border-black/[0.06] bg-background p-4 text-xs leading-relaxed text-muted">
                  {rec.reason}
                </div>
              )
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-[18px] border border-black/[0.06] bg-background p-3.5">
                <span className="text-xs leading-relaxed text-muted">Add a Fit Passport to see your size for this piece.</span>
                <ArrowUpRight size={13} className="shrink-0 text-accent" />
              </div>
            )}
          </div>
        </div>
      </Link>

      <RealShopBar brandId={product.brandId} category={product.category} />

      <button
        type="button"
        onClick={() => toggleSaved(product.id)}
        disabled={!hydrated}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${product.name} from saved products` : `Save ${product.name}`}
        className={cn(
          "absolute right-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur transition-all duration-300",
          saved
            ? "border-accent bg-accent text-white shadow-[0_10px_25px_-12px_rgba(76,61,245,0.8)]"
            : "border-black/10 bg-white/85 text-foreground hover:border-black/30 hover:bg-white",
        )}
      >
        {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
      </button>
    </article>
  );
}
