import Link from "next/link";
import { Heart } from "lucide-react";
import { UBRAND_MAP } from "@/data/universal/brands";
import type { UnivResult } from "@/lib/universal/engine";
import type { FootwearResult } from "@/lib/universal/footwear";
import { categoryLabel, SHOE_TYPE_LABELS, type UProduct, type UShoe } from "@/lib/universal/types";
import { Tilt3D } from "@/components/ui/Tilt3D";
import { cn } from "@/lib/utils";
import { CompatChip, GarmentArt, StatusBadge } from "./ui";
import { overallCompatibility } from "@/lib/universal/engine";

interface BaseProps {
  saved?: boolean;
  onToggleSave?: () => void;
  reasons?: string[];
  className?: string;
}

export function ProductTile({ product, result, saved, onToggleSave, reasons, className }: BaseProps & { product: UProduct; result?: UnivResult | null }) {
  const brand = UBRAND_MAP[product.brandId]?.name ?? product.brandId;
  return (
    <Tilt3D max={6} className="h-full">
    <article className={cn("card group flex h-full flex-col overflow-hidden p-3", className)}>
      <div className="relative">
        <Link href={`/shop/${product.slug}`} aria-label={`${brand} ${product.name}`}>
          <GarmentArt category={product.category} color={product.colorHex} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.02]" />
        </Link>
        {onToggleSave ? (
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            aria-label={saved ? "Remove from saved" : "Save product"}
            className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm transition-colors hover:bg-white"
          >
            <Heart size={16} className={saved ? "fill-accent text-accent" : "text-foreground"} />
          </button>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
        <p className="label-xs">{brand} · {categoryLabel(product.category)}</p>
        <Link href={`/shop/${product.slug}`} className="mt-1 text-[17px] font-bold leading-snug tracking-[-0.02em] hover:text-accent">
          {product.name}
        </Link>
        <p className="mt-1 text-sm text-muted">
          {product.colorName} · {product.fitType} fit · ₹{product.price.toLocaleString("en-IN")}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {result && result.available ? (
            <>
              <span className="rounded-full bg-foreground px-3 py-1 text-xs font-bold text-background">Size {result.recommendedSize}</span>
              <CompatChip level={result.compatibility}>{result.fitScore}/100</CompatChip>
            </>
          ) : result ? (
            <span className="text-xs text-muted">{result.reason}</span>
          ) : null}
        </div>
        {reasons && reasons.length > 0 ? <p className="mt-2 text-xs leading-relaxed text-muted">{reasons.join(" · ")}</p> : null}
        <div className="mt-auto pt-3">
          <StatusBadge status={product.verificationStatus} compact />
        </div>
      </div>
    </article>
    </Tilt3D>
  );
}

export function ShoeTile({ shoe, result, saved, onToggleSave, className }: BaseProps & { shoe: UShoe; result?: FootwearResult | null }) {
  const brand = UBRAND_MAP[shoe.brandId]?.name ?? shoe.brandId;
  return (
    <Tilt3D max={6} className="h-full">
    <article className={cn("card group flex h-full flex-col overflow-hidden p-3", className)}>
      <div className="relative">
        <Link href={`/footwear?shoe=${shoe.slug}`} aria-label={`${brand} ${shoe.name}`}>
          <GarmentArt category="shoe" color={shoe.colorHex} className="aspect-[4/3] w-full" />
        </Link>
        {onToggleSave ? (
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            aria-label={saved ? "Remove from saved" : "Save shoe"}
            className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm"
          >
            <Heart size={16} className={saved ? "fill-accent text-accent" : "text-foreground"} />
          </button>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
        <p className="label-xs">{brand} · {SHOE_TYPE_LABELS[shoe.shoeType]}</p>
        <p className="mt-1 text-[17px] font-bold leading-snug tracking-[-0.02em]">{shoe.name}</p>
        <p className="mt-1 text-sm text-muted">{shoe.colorName} · ₹{shoe.price.toLocaleString("en-IN")}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {result && result.available ? (
            <>
              <span className="rounded-full bg-foreground px-3 py-1 text-xs font-bold text-background">UK/India {result.recommended.uk}</span>
              <CompatChip level={overallCompatibility(result.fitScore)}>{result.fitScore}/100</CompatChip>
            </>
          ) : result ? (
            <span className="text-xs text-muted">{result.reason}</span>
          ) : null}
        </div>
        <div className="mt-auto pt-3">
          <StatusBadge status={shoe.verificationStatus} compact />
        </div>
      </div>
    </article>
    </Tilt3D>
  );
}
