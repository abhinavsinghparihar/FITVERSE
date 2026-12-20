import { Asterisk } from "lucide-react";
import { BRANDS } from "@/data/brands";

export function BrandMarquee() {
  return (
    <section aria-label="Supported brands in the demo" className="border-b border-border bg-background">
      <div className="section-shell flex flex-col gap-2 pb-2 pt-7 sm:flex-row sm:items-center sm:justify-between">
        <p className="label-xs">Supported in the demo · sample sizing datasets</p>
        <p className="text-[11px] text-muted">Brand names identify sizing systems only. No affiliation or official data.</p>
      </div>

      <div className="marquee group relative border-t border-border py-7 sm:py-8">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-background to-transparent sm:w-36" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-background to-transparent sm:w-36" />

        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center">
              {BRANDS.map((brand) => (
                <span
                  key={`${copy}-${brand.id}`}
                  className="flex shrink-0 items-center gap-6 px-6 opacity-40 grayscale transition-all duration-500 group-hover:opacity-100 group-hover:grayscale-0 sm:gap-8 sm:px-8"
                >
                  <span className="whitespace-nowrap text-[clamp(1.3rem,2.7vw,2.4rem)] font-bold uppercase tracking-[-0.035em] text-foreground">
                    {brand.name}
                  </span>
                  <Asterisk size={18} strokeWidth={1.6} className="text-accent/70" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
