"use client";

import { useState } from "react";
import Image from "next/image";
import type { LookbookPhoto } from "@/data/photos";
import { GarmentVisual } from "@/components/ui/GarmentVisual";
import { cn } from "@/lib/utils";

interface PhotoFrameProps {
  photo: LookbookPhoto;
  className?: string;
  priority?: boolean;
  /** Set by the server when the file exists in /public, so a missing file is never requested. */
  hasPhoto?: boolean;
}

/**
 * Photo with graceful fallback. If the file in /public/photos is missing or
 * fails to load, a clean garment illustration is shown instead — never a broken image.
 */
export function PhotoFrame({ photo, className, priority = false, hasPhoto = true }: PhotoFrameProps) {
  const [failed, setFailed] = useState(!hasPhoto);

  return (
    <div className={cn("relative aspect-[4/5] overflow-hidden rounded-[24px] bg-secondary", className)}>
      {failed ? (
        <div className="absolute inset-0 bg-[#ece8e0] p-2.5">
          <GarmentVisual category={photo.fallbackCategory} colorHex={photo.fallbackColor} className="h-full w-full" />
        </div>
      ) : (
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
          quality={72}
          priority={priority}
          loading={priority ? undefined : "lazy"}
          onError={() => setFailed(true)}
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
      )}
      {failed ? null : (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent" />
      )}
    </div>
  );
}
