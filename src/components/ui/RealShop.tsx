import { ArrowUpRight, ExternalLink, Info } from "lucide-react";
import { BRAND_MAP } from "@/data/brands";
import { getRealMatch } from "@/data/real-products";
import type { Category } from "@/lib/types";

interface RealShopProps {
  brandId: string;
  category: Category;
}

/** Compact bar under a product card. Sits outside the card's <Link>, so no nested anchors. */
export function RealShopBar({ brandId, category }: RealShopProps) {
  const real = getRealMatch(brandId, category);
  if (!real) return null;
  const brandName = BRAND_MAP[brandId]?.name ?? "the brand";

  return (
    <a
      href={real.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${real.kind === "product" ? "Buy" : "Browse"} ${real.name} on the ${brandName} website, opens in a new tab`}
      className="group/real flex items-center justify-between gap-3 border-t border-black/[0.07] bg-[#faf9ff] px-4 py-3 transition-colors hover:bg-accent-soft/70 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:px-5"
    >
      <span className="min-w-0">
        <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-accent">
          Real item · {real.region}
        </span>
        <span className="mt-0.5 block truncate text-[12px] font-semibold text-foreground">{real.name}</span>
        <span className="block text-[11px] tabular-nums text-muted">{real.price}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-ink px-3 py-2 text-[11px] font-semibold text-white transition-colors group-hover/real:bg-accent">
        {real.kind === "product" ? "Buy" : "Browse"}
        <ArrowUpRight size={12} />
      </span>
    </a>
  );
}

/** Fuller panel for the product detail page. */
export function RealShopPanel({ brandId, category }: RealShopProps) {
  const real = getRealMatch(brandId, category);
  if (!real) return null;
  const brandName = BRAND_MAP[brandId]?.name ?? "the brand";

  return (
    <div className="mt-5 rounded-[20px] border border-accent/25 bg-[#faf9ff] p-4 sm:p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
        Real {real.kind === "product" ? "product" : "collection"} · {real.region}
      </p>
      <p className="mt-2 text-[17px] font-semibold leading-snug tracking-[-0.025em] text-foreground">{real.name}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">{real.facts}</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xl font-semibold tabular-nums tracking-[-0.03em] text-foreground">{real.price}</p>
          {real.priceNote ? <p className="text-[11px] text-muted">{real.priceNote}</p> : null}
        </div>
        <a
          href={real.url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary group"
        >
          {real.kind === "product" ? `Buy on ${brandName}` : `Browse on ${brandName}`}
          <ExternalLink size={15} />
        </a>
      </div>
      <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-muted">
        <Info size={13} className="mt-0.5 shrink-0" />
        Opens {brandName}&apos;s own website in a new tab. Checked {real.checked}; price, stock and colours may differ. This
        is a real item in the same brand and category, but FITVERSE&apos;s sample measurements are not this item&apos;s
        official size chart — confirm size on the brand page. No affiliate links.
      </p>
    </div>
  );
}
