import Link from "next/link";
import { ArrowUpRight, BrainCircuit, Ruler, ScanSearch, SlidersHorizontal } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";

const STEPS = [
  {
    number: "01",
    icon: Ruler,
    title: "Build your Fit Passport",
    copy: "Add the measurements that matter for the clothes you wear. Skip the ones that do not. Switch between centimetres and inches at any time.",
    meta: "About 90 seconds",
  },
  {
    number: "02",
    icon: SlidersHorizontal,
    title: "Choose how you like to fit",
    copy: "Slim, regular, relaxed or oversized. Your preference becomes a clear ease target, so the same body can get a cleaner or roomier answer.",
    meta: "One setting, every product",
  },
  {
    number: "03",
    icon: ScanSearch,
    title: "Match against the garment",
    copy: "The Universal Size Engine compares your target with each product's garment measurements by chest, shoulder, length, waist, hip and inseam.",
    meta: "Deterministic score, not a guess",
  },
  {
    number: "04",
    icon: BrainCircuit,
    title: "Teach it with Fit Memory",
    copy: "After a purchase, tell FITVERSE what felt tight, loose, short or long. Future targets adjust for similar cuts — your body data never changes.",
    meta: "Gets more personal over time",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 border-b border-border py-20 sm:py-24 lg:py-32">
      <div className="section-shell">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow">How FITVERSE works</p>
            <h2 className="display mt-4 text-balance text-[clamp(2.4rem,5.2vw,4.9rem)]">
              From guesswork to a fit you can <span className="font-editorial font-normal text-accent">understand.</span>
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="max-w-lg text-[15px] leading-relaxed text-muted lg:ml-auto">
              FITVERSE does not ask “what size are you?”. It asks what your body measures, how you want clothes to sit, and how a specific garment is cut. Then it shows its work.
            </p>
            <Link href="/passport" className="link-underline mt-5 text-sm">
              Start your Fit Passport
              <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>

        <div className="mt-10 grid gap-px overflow-hidden rounded-[24px] border border-border bg-border sm:mt-14 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <Reveal key={step.number} delay={index * 0.07} className="bg-white">
                <div className="flex h-full flex-col p-6 transition-colors duration-500 hover:bg-[#fdfcf9] sm:p-7 lg:p-8">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold tabular-nums tracking-[0.2em] text-muted">{step.number}</span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-background text-foreground">
                      <Icon size={17} strokeWidth={1.7} />
                    </span>
                  </div>
                  <h3 className="mt-12 text-[21px] font-bold leading-tight tracking-[-0.035em] text-foreground sm:mt-16 lg:mt-20">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-[14px] leading-relaxed text-muted">{step.copy}</p>
                  <p className="mt-auto pt-7 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">{step.meta}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
