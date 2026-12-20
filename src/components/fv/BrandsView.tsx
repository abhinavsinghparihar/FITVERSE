import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { UBRANDS } from "@/data/universal/brands";
import { PRODUCTS, SHOES, brandStats } from "@/data/universal/catalog";
import { SEGMENT_LABELS } from "@/lib/universal/types";
import { PageHeader } from "./ui";

export function BrandsView() {
  const verified = [...PRODUCTS, ...SHOES].filter((i) => i.verificationStatus === "verified").length;
  return (
    <div className="pb-24">
      <PageHeader eyebrow="Brands" title="Every brand," accent="one passport.">
        FITVERSE compares your measurements with each product&rsquo;s own garment measurements. Brand names only identify the sizing systems being compared; there is no partnership or endorsement.
      </PageHeader>
      <div className="section-shell mt-8">
        <div className="rounded-2xl border border-accent/25 bg-accent-soft/50 p-4 text-sm text-accent-strong">
          <strong>Data status:</strong> {verified} verified records · every other record is clearly labelled <strong>sample demo data</strong> or <strong>pending verification</strong>. Nothing here is an official brand size chart.
        </div>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {UBRANDS.map((brand) => {
            const stats = brandStats(brand.id);
            return (
              <li key={brand.id} className="card flex flex-col p-6">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-sm font-black text-white">{brand.monogram}</span>
                  <span className="label-xs">{brand.origin}</span>
                </div>
                <h2 className="mt-5 text-2xl font-black tracking-[-0.04em]">{brand.name}</h2>
                <p className="mt-1 text-sm text-muted">{brand.positioning}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {stats.segments.map((s) => <span key={s} className="chip">{SEGMENT_LABELS[s]}</span>)}
                </div>
                <p className="mt-4 text-xs text-muted">
                  {stats.clothing} clothing · {stats.shoes} footwear · {stats.verified} verified · {stats.demo} demo · {stats.pending} pending
                </p>
                <div className="mt-5 flex flex-wrap gap-4 pt-1">
                  <Link href={`/explore?brand=${brand.id}`} className="link-underline text-sm">Browse products <ArrowUpRight size={13} /></Link>
                  <Link href={`/compare?from=${brand.id}`} className="link-underline text-sm">Translate sizes <ArrowUpRight size={13} /></Link>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-8 text-sm text-muted">
          Want to add an official, verified chart? See <code className="rounded bg-secondary px-1.5 py-0.5">src/data/universal/verified.ts</code>: add records with a source and a verification date and they appear here automatically.
        </p>
      </div>
    </div>
  );
}
