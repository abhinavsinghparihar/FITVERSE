import Link from "next/link";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import { PRODUCT_MAP } from "@/data/products";
import { SAMPLE_FIT_MEMORY } from "@/data/demo";
import { recommendSize } from "@/lib/engine";
import { DEMO_PROFILE } from "@/lib/profile";
import { BrandMark } from "@/components/ui/BrandMark";
import { Reveal } from "@/components/ui/Reveal";

const FEEDBACK_ROWS = [
  { label: "Chest", options: ["Too tight", "Perfect", "Too loose"], selected: "Too tight" },
  { label: "Shoulders", options: ["Too tight", "Perfect", "Too loose"], selected: "Perfect" },
  { label: "Length", options: ["Too short", "Perfect", "Too long"], selected: "Too short" },
];

export function FitMemorySection() {
  const product = PRODUCT_MAP["hm-everyday-tee"];
  const before = recommendSize(DEMO_PROFILE, product, []);
  const after = recommendSize(DEMO_PROFILE, product, SAMPLE_FIT_MEMORY);

  const chestShift = after.available ? after.memory.byDimension.chest ?? 0 : 0;
  const lengthShift = after.available ? after.memory.byDimension.length ?? 0 : 0;

  return (
    <section id="memory" className="scroll-mt-24 border-b border-border py-20 sm:py-24 lg:py-28">
      <div className="section-shell">
        <div className="relative isolate overflow-hidden rounded-[32px] bg-ink px-6 py-10 text-white sm:px-10 sm:py-12 lg:px-14 lg:py-16">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div className="soft-pulse absolute -right-24 -top-28 h-[420px] w-[420px] rounded-full bg-accent/45 blur-[120px]" />
            <div className="absolute -bottom-40 left-1/3 h-[360px] w-[360px] rounded-full bg-[#7c5cff]/25 blur-[110px]" />
            <div className="dot-grid absolute inset-0 opacity-[0.12]" />
          </div>

          <div className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-7">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/50">Personal Fit Memory</p>
              <h2 className="mt-4 max-w-2xl text-balance text-[clamp(2.35rem,5vw,4.6rem)] font-black leading-[0.94] tracking-[-0.05em] text-white">
                Your feedback makes the next size <span className="font-editorial font-normal text-accent-soft">smarter.</span>
              </h2>
              <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-white/65">
                One purchase should teach FITVERSE something. Tell it what felt tight, loose, short or long. Fit Memory adjusts your fit target for similar cuts — and shows you exactly what changed.
              </p>

              {before.available && after.available ? (
                <div className="mt-9 rounded-[22px] border border-white/10 bg-white/[0.055] p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="flex-1">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">Without memory</p>
                      <div className="mt-2 flex items-baseline gap-3">
                        <span className="text-[42px] font-black leading-none tracking-[-0.06em] text-white">{before.recommendedSize}</span>
                        <span className="text-xs text-white/50">{before.confidence}% confidence</span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-white/45">Same product. Fresh sample profile.</p>
                    </div>

                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/70">
                      <ArrowRight size={15} />
                    </span>

                    <div className="flex-1">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-accent-soft/80">With 1 sample feedback</p>
                      <div className="mt-2 flex items-baseline gap-3">
                        <span className="text-[42px] font-black leading-none tracking-[-0.06em] text-white">{after.recommendedSize}</span>
                        <span className="text-xs text-white/50">{after.confidence}% confidence</span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-white/45">Same body. Same product. Smarter target.</p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                    {chestShift !== 0 ? (
                      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-white/75">
                        Chest target {chestShift > 0 ? "+" : ""}
                        {chestShift} cm
                      </span>
                    ) : null}
                    {lengthShift !== 0 ? (
                      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-white/75">
                        Length target {lengthShift > 0 ? "+" : ""}
                        {lengthShift} cm
                      </span>
                    ) : null}
                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-white/75">
                      Body measurements unchanged
                    </span>
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-white/55">
                    The size moves from {before.recommendedSize} to {after.recommendedSize} because the sample buyer said the chest ran tight and the length ran short. Your measurements are never rewritten — only the target ease for similar garments.
                  </p>
                </div>
              ) : null}

              <div className="mt-7 flex flex-wrap items-center gap-5">
                <Link href="/demo" className="btn bg-white px-6 py-3.5 text-sm font-semibold text-ink hover:bg-accent-soft">
                  Try Fit Memory in the demo
                  <ArrowUpRight size={15} />
                </Link>
                <p className="max-w-xs text-[11px] leading-relaxed text-white/45">
                  Every entry can be viewed, edited or deleted in your dashboard. Adjustments are capped and explained.
                </p>
              </div>
            </div>

            <Reveal className="lg:col-span-5" delay={0.1} y={28}>
              <div className="relative">
                <div className="absolute -inset-4 -z-10 rounded-[32px] bg-white/[0.04] blur-xl" />
                <div className="rounded-[26px] bg-white p-5 text-foreground shadow-[0_36px_90px_-36px_rgba(0,0,0,0.7)] sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                      <Sparkles size={13} className="text-accent" />
                      Post-purchase feedback
                    </span>
                    <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-accent-strong">
                      Sample record
                    </span>
                  </div>

                  <div className="mt-5 flex items-center gap-3 rounded-[18px] border border-black/[0.06] bg-background p-3">
                    <BrandMark monogram="H&M" size="md" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">H&amp;M · T-Shirts</p>
                      <p className="mt-0.5 truncate text-sm font-semibold tracking-[-0.01em]">Everyday Regular Fit Tee · size M</p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-4">
                    {FEEDBACK_ROWS.map((row) => (
                      <div key={row.label}>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{row.label}</p>
                        <div className="mt-2 grid grid-cols-3 gap-1.5">
                          {row.options.map((option) => {
                            const active = option === row.selected;
                            return (
                              <span
                                key={option}
                                className={
                                  active
                                    ? "rounded-full bg-accent px-2 py-2 text-center text-[11px] font-medium text-white"
                                    : "rounded-full border border-black/[0.08] bg-white px-2 py-2 text-center text-[11px] text-muted"
                                }
                              >
                                {option}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 rounded-[16px] bg-ink px-4 py-3.5 text-white">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">Saved to Fit Memory</p>
                      <p className="mt-0.5 text-xs text-white/75">Chest +{chestShift || 4} cm · Length +{lengthShift || 2.9} cm</p>
                    </div>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent">
                      <ArrowUpRight size={14} />
                    </span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
