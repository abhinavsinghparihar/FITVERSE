import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { BrandFitTable } from "@/components/BrandFitTable";
import { Reveal } from "@/components/ui/Reveal";
import { DEMO_PROFILE } from "@/lib/profile";

const POINTS = [
  "The product cut drives the result, not the letter on the label.",
  "Every match is calculated live from sample garment measurements.",
  "Confidence drops when data is demo-only or a measurement is missing.",
];

export function BrandComparePreview() {
  return (
    <section id="compare" className="scroll-mt-24 border-b border-border py-20 sm:py-24 lg:py-32">
      <div className="section-shell grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
        <div className="lg:sticky lg:top-28 lg:col-span-5">
          <p className="eyebrow">One profile, multiple brands</p>
          <h2 className="display mt-4 text-balance text-[clamp(2.4rem,5vw,4.6rem)]">
            Same you.
            <br />
            <span className="font-editorial font-normal text-accent">Different labels.</span>
          </h2>
          <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-muted">
            A 90 cm chest with a regular preference can land in M at one brand and L at another. Not because your body changed — because the garment did. FITVERSE reads each product&apos;s measurements, then recommends the closest label.
          </p>

          <ul className="mt-7 space-y-3.5">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-sm leading-relaxed text-foreground/80">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <Check size={12} strokeWidth={2.6} />
                </span>
                {point}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/compare" className="btn-primary group">
              Open the Size Translator
              <ArrowUpRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <Link href="/discover" className="link-underline text-sm">
              Browse demo products
              <ArrowUpRight size={13} />
            </Link>
          </div>

          <div className="mt-9 rounded-[20px] border border-black/[0.07] bg-white/55 p-4 text-xs leading-relaxed text-muted">
            <span className="font-semibold text-foreground">Sample profile:</span> 167 cm · 60 kg · chest 90 cm · waist 76 cm · shoulder 42 cm · regular fit. Hip and inseam are not set, so bottom recommendations are waist-led.
          </div>
        </div>

        <Reveal className="lg:col-span-7">
          <BrandFitTable
            profile={DEMO_PROFILE}
            categories={["T-Shirts", "Shirts", "Jeans"]}
            title="Sample profile · live brand comparison"
          />
        </Reveal>
      </div>
    </section>
  );
}
