import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ScrollRevealText } from "@/components/ui/ScrollRevealText";

const MANIFESTO =
  "Most size charts ask you to guess. FITVERSE gives you a measurement-based answer, then learns from what you actually wear. No vanity sizing. No invented charts. No judgement about your body. Just a clearer way to buy the clothes you already like.";

const PRINCIPLES = [
  {
    number: "01",
    title: "Measurements, not labels",
    copy: "A size M is a starting point, not a promise. The garment's actual dimensions decide the match.",
  },
  {
    number: "02",
    title: "Honest by default",
    copy: "Demo data is named demo data. Missing measurements return no recommendation, not a confident guess.",
  },
  {
    number: "03",
    title: "Feedback becomes memory",
    copy: "Purchases teach FITVERSE about ease in similar cuts. Your body measurements are never rewritten.",
  },
  {
    number: "04",
    title: "Private by design",
    copy: "No public profiles and no selling body data. In the local demo, your passport never leaves this browser.",
  },
];

export function WhyFitverse() {
  return (
    <section id="why" className="scroll-mt-24 border-b border-border py-20 sm:py-24 lg:py-32">
      <div className="section-shell">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="eyebrow">Why FITVERSE</p>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">A fit platform, not another store</p>
        </div>

        <ScrollRevealText
          text={MANIFESTO}
          className="mt-8 max-w-[1180px] text-[clamp(1.9rem,4.5vw,4.6rem)] font-medium leading-[1.08] tracking-[-0.048em] text-foreground"
        />

        <div className="mt-14 grid gap-px overflow-hidden rounded-[24px] border border-border bg-border sm:mt-20 sm:grid-cols-2 lg:grid-cols-4">
          {PRINCIPLES.map((principle) => (
            <div key={principle.number} className="flex min-h-[230px] flex-col bg-white p-6 sm:p-7">
              <span className="text-[11px] font-semibold tabular-nums tracking-[0.2em] text-accent">{principle.number}</span>
              <h3 className="mt-8 text-[19px] font-bold leading-tight tracking-[-0.03em] text-foreground">{principle.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{principle.copy}</p>
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-5">
          <Link href="/privacy" className="link-underline text-sm">
            Read our privacy notes
            <ArrowUpRight size={13} />
          </Link>
          <Link href="/passport" className="link-underline text-sm">
            Create your Fit Passport
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </section>
  );
}
