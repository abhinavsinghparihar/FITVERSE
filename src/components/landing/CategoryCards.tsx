import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { GarmentArt } from "@/components/fv/ui";
import { Tilt3D } from "@/components/ui/Tilt3D";
import { PRODUCTS } from "@/data/universal/catalog";
import { SEGMENTS, SEGMENT_CATEGORIES, SEGMENT_LABELS, type CategoryId, type Segment } from "@/lib/universal/types";

const CARD: Record<Segment, { blurb: string; art: CategoryId; color: string }> = {
  men: { blurb: "Tees, shirts, jeans, jackets and more.", art: "shirts", color: "#3D5A80" },
  women: { blurb: "Tops, dresses, jeans, skirts and more.", art: "dresses", color: "#A93232" },
  kids: { blurb: "Baby to 17 years, with a growth tracker.", art: "tshirts", color: "#3F6B52" },
  unisex: { blurb: "Hoodies, sweatshirts and joggers.", art: "hoodies", color: "#939391" },
};

export function CategoryCards() {
  return (
    <section id="categories" className="scroll-mt-24 border-b border-border py-16 sm:py-20">
      <div className="section-shell">
        <p className="eyebrow">Start here</p>
        <h2 className="display mt-3 text-[clamp(2rem,4.5vw,3.6rem)]">
          Who are you <span className="font-editorial font-normal text-accent">shopping for?</span>
        </h2>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {SEGMENTS.map((segment) => {
            const count = PRODUCTS.filter((p) => p.segment === segment).length;
            const c = CARD[segment];
            return (
              <li key={segment} className="[perspective:1200px]">
                <Tilt3D max={10} className="h-full">
                <Link href={`/passport?for=${segment}`} className="card group flex h-full flex-col p-3 transition-transform duration-300 hover:-translate-y-1" aria-label={`Find my size: ${SEGMENT_LABELS[segment]}`}>
                  <GarmentArt category={c.art} color={c.color} className="aspect-[4/3] w-full" />
                  <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-2xl font-black tracking-[-0.05em]">{SEGMENT_LABELS[segment]}</h3>
                      <ArrowUpRight size={18} className="text-muted transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                    </div>
                    <p className="mt-1 text-sm text-muted">{c.blurb}</p>
                    <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{SEGMENT_CATEGORIES[segment].length} categories · {count} sample items</p>
                  </div>
                </Link>
                </Tilt3D>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
