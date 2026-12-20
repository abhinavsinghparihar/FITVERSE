"use client";

import { useEffect, useRef, useState } from "react";
import { getRealMatch } from "@/data/real-products";
import type { Product } from "@/lib/types";
import { GarmentVisual } from "@/components/ui/GarmentVisual";
import { cn } from "@/lib/utils";

interface ProductImageProps {
  product: Product;
  className?: string;
  /** Extra classes for the real photo wrapper (aspect ratio etc.). */
  photoClassName?: string;
}

/**
 * Shows the brand's own product photo when a verified real item exists for this
 * brand and category. Falls back to the sample garment illustration if there is
 * no photo or it fails to load (offline, blocked, or the brand moved the file).
 */
export function ProductImage({ product, className, photoClassName }: ProductImageProps) {
  const real = getRealMatch(product.brandId, product.category);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // An image that fails while the page is still hydrating fires `error` before React
  // attaches onError, so re-check the element once mounted.
  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth === 0) setFailed(true);
  }, [real?.imageUrl]);

  if (!real?.imageUrl || failed) {
    return (
      <GarmentVisual
        category={product.category}
        colorHex={product.colorHex}
        colorName={product.colorName}
        fitType={product.fitType}
        className={className}
      />
    );
  }

  return (
    <div className={cn("relative overflow-hidden rounded-[20px] bg-[#f1efea]", photoClassName ?? "aspect-[4/5]")}>
      {/* eslint-disable-next-line @next/next/no-img-element -- hot-linked from the brand's CDN on purpose */}
      <img
        ref={imgRef}
        src={real.imageUrl}
        alt={`${real.name} — photo from ${real.brandCredit}`}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover object-top"
      />
      <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-black/65 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-sm">
        Real photo · {real.brandCredit}
      </span>
    </div>
  );
}
