import Link from "next/link";
import { ArrowDown, ArrowUpRight, Check } from "lucide-react";
import { HeroFitVisual } from "@/components/HeroFitVisual";
import { Tilt3D } from "@/components/ui/Tilt3D";
import { UBRANDS } from "@/data/universal/brands";
import { PRODUCTS, SHOES } from "@/data/universal/catalog";

const HERO_FACTS = [
  { value: String(UBRANDS.length), label: "Supported brands" },
  { value: String(PRODUCTS.length + SHOES.length), label: "Demo products & shoes" },
  { value: "4", label: "Men, Women, Kids, Unisex" },
];

const HERO_POINTS = ["No sign-up for the demo", "Private, stored in this browser", "cm or inches"];

export function Hero() {
  return (
    <section className="relative isolate flex min-h-screen flex-col overflow-hidden border-b border-border pb-14 pt-28 sm:pt-32 lg:pb-16 lg:pt-36">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="soft-grid absolute inset-0 opacity-55 [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />
        <div className="absolute -right-36 -top-20 h-[540px] w-[540px] rounded-full bg-accent-soft/80 blur-[130px]" />
        <div className="absolute -left-40 top-[38%] h-[440px] w-[440px] rounded-full bg-white/80 blur-[110px]" />
        <div className="halftone absolute right-0 top-24 h-[440px] w-[56%] opacity-25" />
      </div>

      <div className="section-shell flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <span className="flex items-center gap-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-50" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            Universal fit intelligence
          </span>
          <span className="hidden text-[10px] font-semibold uppercase tracking-[0.2em] text-muted sm:block">
            Fit Passport / Size Engine / Fit Memory
          </span>
        </div>

        <h1 className="display mt-8 text-[clamp(3rem,9.7vw,9.1rem)] leading-[0.87] tracking-[-0.06em] text-foreground sm:mt-10 lg:mt-12">
          <span className="block">Your Body.</span>
          <span className="block">
            Your <span className="font-editorial font-normal tracking-[-0.045em] text-accent">Fit.</span>
          </span>
          <span className="block">Every Brand.</span>
        </h1>

        <div className="mt-8 grid gap-9 sm:mt-10 lg:mt-12 lg:grid-cols-12 lg:items-end lg:gap-8">
          <div className="lg:col-span-7">
            <p className="max-w-2xl text-pretty text-[17px] leading-relaxed text-muted sm:text-[19px] lg:text-[21px]">
              One Body. Every Brand. The Right Fit. Measure once, keep a private Fit Passport for yourself and your family, and find your size across supported brands.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link href="/passport" className="btn-primary group">
                Find My Size
                <ArrowUpRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
              <Link href="/brands" className="btn-secondary group">
                Explore Brands
                <ArrowUpRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </div>

            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
              {HERO_POINTS.map((point) => (
                <li key={point} className="flex items-center gap-1.5 text-xs text-muted">
                  <Check size={13} className="text-accent" strokeWidth={2.4} />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5">
            <div className="grid grid-cols-3 gap-5 border-t border-border pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              {HERO_FACTS.map((fact) => (
                <div key={fact.label}>
                  <p className="text-[clamp(2rem,4vw,2.8rem)] font-black leading-none tracking-[-0.06em] text-foreground">
                    {fact.value}
                  </p>
                  <p className="mt-2 max-w-[92px] text-[11px] leading-snug text-muted">{fact.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-5 text-[11px] leading-relaxed text-muted lg:border-l lg:border-border lg:pl-8">
              All sizing data in this prototype is clearly labelled demo data — not official brand charts.
            </p>
          </div>
        </div>

        <div className="mt-11 sm:mt-14 lg:mt-16">
          <Tilt3D max={3.5}>
            <HeroFitVisual />
          </Tilt3D>
        </div>

        <div className="mt-10 flex justify-center">
          <Link href="#how-it-works" className="group inline-flex flex-col items-center gap-2 text-muted transition-colors hover:text-foreground">
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em]">Scroll to see how it works</span>
            <span className="float-chevron flex h-8 w-8 items-center justify-center rounded-full border border-black/10 bg-white/50">
              <ArrowDown size={14} />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
