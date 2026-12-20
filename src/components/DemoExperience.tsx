"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, RotateCcw, Sparkles } from "lucide-react";
import { useFitverse } from "@/components/providers/FitverseProvider";
import { PRODUCT_MAP } from "@/data/products";
import { SAMPLE_FIT_MEMORY } from "@/data/demo";
import { recommendSize } from "@/lib/engine";
import { DEMO_PROFILE, FIT_LABELS } from "@/lib/profile";

const STORY_CARDS = [
  {
    number: "01",
    label: "The problem",
    title: "Size labels are not a standard.",
    copy: "A medium in one brand is not a medium in another. Even inside one brand, a slim tee and an oversized hoodie can need different labels for the same body.",
  },
  {
    number: "02",
    label: "The solution",
    title: "One Fit Passport. Every brand.",
    copy: "Enter your measurements and preferred ease once. FITVERSE compares them with each product's garment measurements, not with a brand name or a guess.",
  },
  {
    number: "03",
    label: "The innovation",
    title: "Fit Memory learns from purchases.",
    copy: "Feedback like “chest ran tight” adjusts the target ease for similar cuts. One sample entry already moves the H&M tee recommendation from M to L.",
  },
  {
    number: "04",
    label: "The technology",
    title: "Explainable engine, AWS-ready path.",
    copy: "A deterministic scoring engine in TypeScript, honest demo labels, local-first privacy, and a modular AWS design with Cognito, Lambda, DynamoDB, API Gateway and EventBridge.",
  },
];

const DEMO_STEPS = [
  {
    number: "01",
    title: "Open the sample dashboard",
    copy: "See the Fit Passport, brand comparison, recent matches, saved products and the seeded sample Fit Memory entry in one place.",
    href: "/dashboard",
    action: "Open dashboard",
  },
  {
    number: "02",
    title: "Inspect the H&M tee",
    copy: "With the sample feedback applied, the engine shifts the Everyday Tee from M (94%) to L (92%). Open the product to see every match score and why the size moved.",
    href: "/products/hm-everyday-tee",
    action: "View product fit",
  },
  {
    number: "03",
    title: "Add or edit a feedback entry",
    copy: "Open any product, choose “Add sample fit feedback” and mark the chest as too loose or too tight. Watch the recommendation and recent history recalculate.",
    href: "/products/zara-essential-slim-tee",
    action: "Try a slim tee",
  },
  {
    number: "04",
    title: "Search with the Reverse Fit Finder",
    copy: "Try the example “black oversized T-shirts with a relaxed shoulder fit and regular length”. It resolves to three live demo matches ranked by fit confidence.",
    href: "/discover",
    action: "Open finder",
  },
  {
    number: "05",
    title: "Translate H&M M to Zara",
    copy: "Compare the garment measurements side by side: chest, shoulder, length, a compatibility score, and a chart across all ten demo brands.",
    href: "/compare",
    action: "Open translator",
  },
];

export function DemoExperience() {
  const { hydrated, enterDemo, resetDemo } = useFitverse();

  // Wait for the provider to finish reading saved state so entering demo mode
  // is not overwritten by hydration.
  useEffect(() => {
    if (hydrated) enterDemo();
  }, [hydrated, enterDemo]);

  const hmTee = PRODUCT_MAP["hm-everyday-tee"];
  const before = recommendSize(DEMO_PROFILE, hmTee, []);
  const after = recommendSize(DEMO_PROFILE, hmTee, SAMPLE_FIT_MEMORY);

  return (
    <section className="relative isolate overflow-hidden pb-20 pt-28 sm:pt-32 lg:pb-28 lg:pt-36">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="soft-grid absolute inset-0 opacity-45 [mask-image:linear-gradient(to_bottom,black,transparent_58%)]" />
        <div className="absolute -right-36 top-10 h-[460px] w-[460px] rounded-full bg-accent-soft/75 blur-[130px]" />
        <div className="halftone absolute right-0 top-28 h-[380px] w-[46%] opacity-20" />
      </div>

      <div className="section-shell">
        <div className="flex flex-wrap items-center gap-3">
          <p className="eyebrow">Live demo · 30-second tour</p>
          <span className="chip-accent text-[10px]">
            <Sparkles size={11} />
            Sample data only
          </span>
        </div>

        <div className="mt-5 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <h1 className="display text-balance text-[clamp(2.8rem,6.1vw,5.9rem)]">
              One body. Ten brands.
              <br />
              <span className="font-editorial font-normal text-accent">A fit that learns.</span>
            </h1>
          </div>
          <div className="lg:col-span-4">
            <p className="max-w-md text-[15px] leading-relaxed text-muted lg:ml-auto">
              No registration. No setup. This guided demo loads the sample Fit Passport with the exact values below, so you can test every major flow in a few clicks.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 lg:justify-end">
              <button
                type="button"
                onClick={() => {
                  resetDemo();
                }}
                className="btn-secondary btn-sm bg-white"
              >
                <RotateCcw size={13} />
                Reset sample data
              </button>
            </div>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-4 rounded-[26px] bg-ink p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">Sample Fit Passport</p>
              <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/80">
                Demo mode active
              </span>
            </div>
            <p className="mt-3 text-[19px] font-semibold leading-snug tracking-[-0.025em] text-white sm:text-[22px]">
              167 cm · 60 kg · chest 90 cm · waist 76 cm · shoulder 42 cm · {FIT_LABELS[DEMO_PROFILE.fitPreference]} fit
            </p>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-white/50">
              The sample profile has no hip or inseam, so bottom recommendations are waist-led, report lower data coverage and say so. That is intentional: FITVERSE does not invent missing measurements.
            </p>
          </div>
          <Link href="/dashboard" className="btn shrink-0 bg-white px-6 py-3.5 text-sm font-semibold text-ink hover:bg-accent-soft">
            Open sample dashboard
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STORY_CARDS.map((card) => (
            <div key={card.number} className="flex min-h-[250px] flex-col rounded-[24px] border border-black/[0.07] bg-white p-6">
              <div className="flex items-center justify-between">
                <span className="label-xs">{card.label}</span>
                <span className="text-[11px] font-semibold tabular-nums tracking-[0.16em] text-accent">{card.number}</span>
              </div>
              <h2 className="mt-8 text-[22px] font-bold leading-[1.08] tracking-[-0.035em] text-foreground">{card.title}</h2>
              <p className="mt-3 text-[13px] leading-relaxed text-muted">{card.copy}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div className="flex items-end justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="eyebrow">The five-minute path</p>
                <h2 className="mt-2 text-[clamp(1.9rem,3.5vw,2.8rem)] font-black leading-[0.98] tracking-[-0.045em] text-foreground">
                  Click through the story.
                </h2>
              </div>
              <span className="hidden text-[11px] text-muted sm:block">Recommended order</span>
            </div>

            <ol className="divide-y divide-border border-b border-border">
              {DEMO_STEPS.map((step) => (
                <li key={step.number} className="grid grid-cols-[36px_1fr] gap-3 py-5 sm:grid-cols-[48px_1fr_auto] sm:items-center sm:gap-5">
                  <span className="pt-0.5 text-[11px] font-semibold tabular-nums tracking-[0.16em] text-accent">{step.number}</span>
                  <div>
                    <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground sm:text-[19px]">{step.title}</h3>
                    <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-muted">{step.copy}</p>
                  </div>
                  <Link href={step.href} className="btn-secondary btn-sm col-start-2 mt-2 w-fit bg-white sm:col-start-auto sm:mt-0">
                    {step.action}
                    <ArrowUpRight size={13} />
                  </Link>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <div className="card overflow-hidden">
                <div className="flex items-center justify-between border-b border-border px-5 py-4">
                  <p className="label-xs">Why the H&amp;M tee moves</p>
                  <span className="rounded-full border border-accent/15 bg-accent-soft px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-accent-strong">
                    Live engine
                  </span>
                </div>
                <div className="p-5 sm:p-6">
                  <div className="flex items-center gap-3 rounded-[18px] border border-black/[0.06] bg-background p-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-black text-foreground">M</span>
                    <div className="flex-1">
                      <p className="label-xs">Without Fit Memory</p>
                      <p className="mt-0.5 text-sm font-semibold text-foreground">Everyday Regular Fit Tee · size M</p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-foreground">{before.available ? `${before.confidence}%` : "—"}</span>
                  </div>

                  <div className="my-3 flex items-center justify-center">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-white">
                      <Sparkles size={14} />
                    </span>
                  </div>

                  <div className="flex items-center gap-3 rounded-[18px] border border-accent/20 bg-accent-soft/50 p-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-sm font-black text-white">L</span>
                    <div className="flex-1">
                      <p className="label-xs text-accent-strong">With sample feedback</p>
                      <p className="mt-0.5 text-sm font-semibold text-foreground">Chest ran tight · length ran short</p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-foreground">{after.available ? `${after.confidence}%` : "—"}</span>
                  </div>

                  {after.available ? (
                    <ul className="mt-5 space-y-2.5">
                      {after.memory.reasons.map((reason) => (
                        <li key={reason} className="flex items-start gap-2 text-xs leading-relaxed text-muted">
                          <Check size={13} className="mt-0.5 shrink-0 text-accent" strokeWidth={2.4} />
                          {reason}
                        </li>
                      ))}
                      <li className="flex items-start gap-2 text-xs leading-relaxed text-muted">
                        <Check size={13} className="mt-0.5 shrink-0 text-accent" strokeWidth={2.4} />
                        Body measurements stay unchanged: chest {DEMO_PROFILE.chestCm} cm, shoulder {DEMO_PROFILE.shoulderCm} cm.
                      </li>
                    </ul>
                  ) : null}

                  <Link href="/products/hm-everyday-tee" className="btn-primary btn-sm mt-5 w-full">
                    See this recommendation in full
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-2.5 rounded-[18px] border border-border bg-white/55 p-4 text-[11px] leading-relaxed text-muted">
                <Sparkles size={14} className="mt-0.5 shrink-0 text-accent" />
                Everything on this page and in the sample workspace is demo data. Real brand charts are not included in this prototype. A full click-by-click video script is in <span className="font-medium text-foreground">docs/DEMO_SCRIPT.md</span>.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
