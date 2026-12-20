import Link from "next/link";
import { ArrowUpRight, Info } from "lucide-react";
import { BRANDS } from "@/data/brands";
import { BrandMark } from "@/components/ui/BrandMark";
import { Reveal } from "@/components/ui/Reveal";

export function SupportedBrands() {
  return (
    <section id="brands" className="scroll-mt-24 border-b border-border py-20 sm:py-24 lg:py-32">
      <div className="section-shell">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow">Supported brands</p>
            <h2 className="display mt-4 text-balance text-[clamp(2.4rem,5.2vw,4.8rem)]">
              Built for the brands you <span className="font-editorial font-normal text-accent">already wear.</span>
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="max-w-lg text-[15px] leading-relaxed text-muted lg:ml-auto">
              Ten sizing systems, five garment categories and fifty sample products. The architecture is ready for verified charts and more Indian or global brands — without touching the recommendation engine.
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-3 sm:mt-14 sm:grid-cols-2 lg:grid-cols-5">
          {BRANDS.map((brand, index) => (
            <Reveal key={brand.id} delay={Math.min(index * 0.035, 0.3)} className="h-full">
              <article className="group flex h-full flex-col rounded-[22px] border border-black/[0.08] bg-white p-5 transition-all duration-500 ease-out hover:-translate-y-1 hover:border-accent/30 hover:shadow-[0_26px_55px_-34px_rgba(76,61,245,0.55)]">
                <div className="flex items-center justify-between">
                  <BrandMark monogram={brand.monogram} size="md" />
                  <span className="label-xs">{brand.origin}</span>
                </div>
                <h3 className="mt-8 text-[21px] font-bold leading-none tracking-[-0.035em] text-foreground">{brand.name}</h3>
                <p className="mt-2 text-xs leading-relaxed text-muted">{brand.positioning}</p>
                <div className="mt-auto flex items-center justify-between border-t border-border pt-4 text-[10px] text-muted">
                  <span>5 categories</span>
                  <span className="flex items-center gap-1.5 font-medium uppercase tracking-[0.1em]">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    Demo chart
                  </span>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <div className="mt-7 flex flex-col gap-4 rounded-[20px] border border-black/[0.07] bg-white/55 p-5 text-xs leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="flex max-w-3xl items-start gap-2.5">
            <Info size={14} className="mt-0.5 shrink-0 text-muted" />
            <span>
              Brand names are used only to identify sizing systems being compared. FITVERSE is independent and not affiliated with these brands. Every current product and chart is sample demo data, not official.
            </span>
          </p>
          <Link href="/compare" className="link-underline shrink-0 self-start text-xs sm:self-auto">
            Compare brand labels
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </section>
  );
}
