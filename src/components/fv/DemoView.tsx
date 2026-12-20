"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, RotateCcw } from "lucide-react";
import { PRODUCT_MAP, SHOE_MAP } from "@/data/universal/catalog";
import { buildDemoState, DEMO_IDS } from "@/data/universal/demo";
import { recommendForProduct } from "@/lib/universal/engine";
import { recommendShoe } from "@/lib/universal/footwear";
import { SEGMENT_LABELS } from "@/lib/universal/types";
import { useFamily } from "./FamilyProvider";
import { CompatChip, DemoTag, PageHeader } from "./ui";

const SHOW: Array<{ memberId: string; productId: string; shoeId: string }> = [
  { memberId: DEMO_IDS.men, productId: "hm-everyday-tee", shoeId: "nike-men-shoe-air-max-everyday" },
  { memberId: DEMO_IDS.women, productId: "hm-women-wrap-midi-dress", shoeId: "bata-women-shoe-ballet-flats" },
  { memberId: DEMO_IDS.kidsSmall, productId: "hm-kids-kids-printed-tee", shoeId: "nike-kids-shoe-star-runner-kids" },
  { memberId: DEMO_IDS.unisex, productId: "nike-unisex-club-fleece-pullover-hoodie", shoeId: "adidas-unisex-shoe-samba-og" },
  { memberId: DEMO_IDS.kidsBig, productId: "biba-kids-girls-cotton-frock", shoeId: "campus-kids-shoe-mini-runner" },
];

const STOPS = [
  { n: 1, title: "Men's Fit Passport", text: "Rohan: chest, waist, hip, shoulder, sleeve and inseam in one passport.", memberId: DEMO_IDS.men, href: "/dashboard" },
  { n: 2, title: "Women's Fit Passport", text: "Priya: bust, underbust, waist, hip and dress sizing.", memberId: DEMO_IDS.women, href: "/dashboard" },
  { n: 3, title: "Kids' Fit Passport", text: "Aarav (6–8 years): private profile, growth tracker, no age-based guessing.", memberId: DEMO_IDS.kidsSmall, href: "/growth" },
  { n: 4, title: "Unisex recommendations", text: "Sam prefers an oversized fit. See unisex hoodies ranked for Sam.", memberId: DEMO_IDS.unisex, href: "/explore?segment=unisex" },
  { n: 5, title: "Brand comparison", text: "H&M M to Zara and Nike: measurement differences and a compatibility score.", memberId: DEMO_IDS.men, href: "/compare?segment=men&category=tshirts&from=hm" },
  { n: 6, title: "Fit Memory", text: "Rohan said the H&M tee was tight in the chest. Watch the target move.", memberId: DEMO_IDS.men, href: "/shop/hm-everyday-tee" },
  { n: 7, title: "Reverse Fit Finder", text: "Type: black oversized T-shirts with relaxed shoulders and regular length.", memberId: DEMO_IDS.unisex, href: "/discover?q=Find%20black%20oversized%20T-shirts%20with%20relaxed%20shoulders%20and%20regular%20length" },
  { n: 8, title: "Footwear sizing", text: "Foot length to India/UK, US and EU sizes, kept separate from clothing.", memberId: DEMO_IDS.men, href: "/footwear" },
];

export function DemoView() {
  const router = useRouter();
  const { enterDemo, resetDemo, isDemo, exitDemo } = useFamily();
  const rows = useMemo(() => {
    const demo = buildDemoState();
    return SHOW.map((row) => {
      const member = demo.members.find((m) => m.id === row.memberId)!;
      const product = PRODUCT_MAP[row.productId];
      const shoe = SHOE_MAP[row.shoeId];
      return {
        member,
        product,
        shoe,
        clothing: product ? recommendForProduct(member, product, demo.data[member.id].feedback) : null,
        footwear: shoe ? recommendShoe(member, shoe) : null,
      };
    });
  }, []);

  return (
    <div className="pb-28">
      <PageHeader eyebrow="Live demo · DEMO DATA" title="Understand FITVERSE" accent="in 30 seconds.">
        Five fictional people, one passport each. Every measurement and every garment record below is <strong>demo data</strong>. Nothing is an official brand size.
      </PageHeader>
      <div className="section-shell mt-8 space-y-10">
        <section aria-labelledby="glance">
          <h2 id="glance" className="text-2xl font-black tracking-[-0.04em]">At a glance</h2>
          <div className="card mt-4 overflow-x-auto p-2 sm:p-4">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead><tr className="border-b border-border text-[11px] uppercase tracking-[0.14em] text-muted"><th className="p-3">Person</th><th className="p-3">Product</th><th className="p-3">Recommended</th><th className="p-3">Compatibility</th><th className="p-3">Shoe (UK/India)</th></tr></thead>
              <tbody>
                {rows.map(({ member, product, shoe, clothing, footwear }) => (
                  <tr key={member.id} className="border-b border-border/60 last:border-0">
                    <td className="p-3 font-semibold">{member.name}<span className="block text-xs font-normal text-muted">{SEGMENT_LABELS[member.segment]}</span></td>
                    <td className="p-3">{product?.name}</td>
                    <td className="p-3 text-lg font-black">{clothing && clothing.available ? clothing.recommendedSize : "—"}</td>
                    <td className="p-3">{clothing && clothing.available ? <CompatChip level={clothing.compatibility}>{clothing.fitScore}/100</CompatChip> : "—"}</td>
                    <td className="p-3">{footwear && footwear.available ? <span><strong>{footwear.recommended.uk}</strong> <span className="text-xs text-muted">{shoe?.name}</span></span> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted">Computed live by the same deterministic engine the rest of the app uses.</p>
        </section>

        <section aria-labelledby="tour">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="tour" className="text-2xl font-black tracking-[-0.04em]">Guided tour</h2>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary btn-sm" onClick={() => { resetDemo(); }}><RotateCcw size={13} /> Reset demo data</button>
              {isDemo ? <button type="button" className="btn-ghost btn-sm" onClick={exitDemo}>Exit demo</button> : null}
            </div>
          </div>
          <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STOPS.map((stop) => (
              <li key={stop.n} className="card flex flex-col p-5">
                <div className="flex items-center justify-between"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground text-sm font-bold text-background">{stop.n}</span><DemoTag /></div>
                <h3 className="mt-4 text-lg font-black tracking-[-0.03em]">{stop.title}</h3>
                <p className="mt-1 flex-1 text-sm text-muted">{stop.text}</p>
                <button type="button" className="btn-primary btn-sm mt-4" onClick={() => { enterDemo(stop.memberId); router.push(stop.href); }}>Open <ArrowRight size={14} /></button>
              </li>
            ))}
          </ol>
        </section>
        <p className="text-xs text-muted">The demo workspace is stored separately in your browser and never mixes with your own profiles.</p>
      </div>
    </div>
  );
}
