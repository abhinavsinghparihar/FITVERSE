import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { BRAND_MAP } from "@/data/brands";
import { PRODUCT_MAP } from "@/data/products";
import { recommendSize } from "@/lib/engine";
import { DEMO_PROFILE } from "@/lib/profile";
import { formatSignedCm } from "@/lib/engine";
import { BrandMark } from "@/components/ui/BrandMark";
import { GarmentVisual } from "@/components/ui/GarmentVisual";
import { Reveal } from "@/components/ui/Reveal";

const ENGINE_STEPS = [
  {
    number: "01",
    title: "Set the target",
    copy: "Body measurement + preferred ease + any Fit Memory adjustment. For tops, length is guided by your height.",
  },
  {
    number: "02",
    title: "Score every dimension",
    copy: "Chest, shoulder and length for tops. Waist, hip and inseam for bottoms. Each one gets a closeness score.",
  },
  {
    number: "03",
    title: "Weight, check, explain",
    copy: "Fixed weights combine the scores. Safety floors stop a garment that is smaller than your body. The explanation is generated from the same numbers.",
  },
];

export function SmartRecommendation() {
  const product = PRODUCT_MAP["zara-essential-slim-tee"];
  const brand = BRAND_MAP[product.brandId];
  const rec = recommendSize(DEMO_PROFILE, product, []);

  return (
    <section id="engine" className="scroll-mt-24 border-b border-border py-20 sm:py-24 lg:py-32">
      <div className="section-shell grid gap-12 lg:grid-cols-12 lg:items-start lg:gap-14">
        <div className="lg:col-span-5">
          <p className="eyebrow">Smart size recommendations</p>
          <h2 className="display mt-4 text-balance text-[clamp(2.4rem,5vw,4.7rem)]">
            It reads the garment.
            <br />
            Then it fits <span className="font-editorial font-normal text-accent">you.</span>
          </h2>
          <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-muted">
            FITVERSE does not ask an AI model to imagine your body. It uses a deterministic Universal Size Engine that compares your measurements and fit preference with real garment numbers — then tells you how confident it is and why.
          </p>

          <ol className="mt-9 space-y-6 border-t border-border pt-7">
            {ENGINE_STEPS.map((step) => (
              <li key={step.number} className="grid grid-cols-[34px_1fr] gap-3">
                <span className="pt-0.5 text-[11px] font-semibold tabular-nums tracking-[0.16em] text-accent">{step.number}</span>
                <div>
                  <h3 className="text-[16px] font-semibold tracking-[-0.02em] text-foreground">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.copy}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-7 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-black/10 bg-white/60 px-4 py-3 font-mono text-[11px] text-foreground/75">
            <span className="text-accent">match</span>
            <span>=</span>
            <span>100 × exp(−½ × (Δ / σ)²)</span>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/passport" className="btn-primary group">
              Build my Fit Passport
              <ArrowUpRight size={15} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <Link href={`/products/${product.slug}`} className="link-underline text-sm">
              Open this product
              <ArrowUpRight size={13} />
            </Link>
          </div>

          <div className="mt-8 flex items-start gap-2.5 text-xs leading-relaxed text-muted">
            <Check size={14} className="mt-0.5 shrink-0 text-accent" strokeWidth={2.4} />
            <span>Every percentage below is calculated from the demo garment chart. No illustrative numbers are hard-coded.</span>
          </div>
        </div>

        <Reveal className="lg:col-span-7" delay={0.08}>
          <div className="card overflow-hidden p-3 sm:p-4">
            <div className="grid gap-3 sm:grid-cols-[0.82fr_1.18fr]">
              <GarmentVisual
                category={product.category}
                colorHex={product.colorHex}
                colorName={product.colorName}
                fitType={product.fitType}
                className="aspect-[4/3] sm:aspect-auto sm:h-full sm:min-h-[480px]"
                compact
              />

              <div className="flex flex-col rounded-[20px] border border-black/[0.06] bg-background p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <BrandMark monogram={brand?.monogram ?? "ZR"} size="sm" />
                    <div className="min-w-0">
                      <p className="label-xs">{brand?.name ?? "Zara"} · demo product</p>
                      <p className="mt-0.5 truncate text-sm font-semibold tracking-[-0.01em] text-foreground">{product.name}</p>
                    </div>
                  </div>
                  <span className="chip-accent shrink-0 px-2.5 py-1 text-[10px]">Demo data</span>
                </div>

                {rec.available ? (
                  <>
                    <div className="mt-7 flex items-end justify-between gap-4 border-b border-border pb-6">
                      <div>
                        <p className="label-xs">Your recommended size</p>
                        <p className="mt-2 text-[78px] font-black leading-[0.78] tracking-[-0.075em] text-foreground">
                          {rec.recommendedSize}
                        </p>
                        <p className="mt-3 text-xs text-muted">
                          Alternative: <span className="font-medium text-foreground">{rec.alternativeSize ?? "None"}</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="label-xs">Overall fit confidence</p>
                        <p className="mt-1.5 text-[40px] font-bold leading-none tracking-[-0.055em] text-foreground">
                          {rec.confidence}%
                        </p>
                        <p className="mt-2 text-[11px] text-muted">{rec.confidenceLabel} · demo-data factor applied</p>
                      </div>
                    </div>

                    <div className="mt-5 space-y-4">
                      {rec.comparisons.map((comparison, index) => (
                        <div key={comparison.dimension}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-foreground">
                              {comparison.label} match
                              {comparison.dimension === "shoulder" ? " (shoulder width)" : ""}
                            </span>
                            <span className="font-semibold tabular-nums text-foreground">{comparison.matchPercent}%</span>
                          </div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                            <div
                              className="score-bar-fill h-full rounded-full bg-accent"
                              style={{ width: `${comparison.matchPercent}%`, animationDelay: `${index * 130}ms` }}
                            />
                          </div>
                          <div className="mt-1.5 flex justify-between gap-2 text-[10px] tabular-nums text-muted">
                            <span>Garment {comparison.garmentCm} cm</span>
                            <span>
                              Target {comparison.targetCm} cm · {formatSignedCm(comparison.differenceCm)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-auto pt-6">
                      <p className="rounded-[16px] border border-black/[0.06] bg-white px-4 py-3.5 text-xs leading-relaxed text-muted">
                        <span className="font-semibold text-foreground">Why this size: </span>
                        {rec.explanation}
                      </p>
                      <p className="mt-3 text-[10px] uppercase tracking-[0.14em] text-muted">
                        {rec.dataLabel} · {rec.memory.applied ? "Fit Memory applied" : "Fresh profile, no Fit Memory"}
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="mt-6 text-sm text-muted">{rec.reason}</p>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
