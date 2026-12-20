"use client";

import Link from "next/link";
import { useFamily } from "./FamilyProvider";

/** Always-visible reminder while the demo workspace is active. */
export function DemoStrip() {
  const { hydrated, isDemo, exitDemo } = useFamily();
  if (!hydrated || !isDemo) return null;
  return (
    <div role="status" className="fixed inset-x-3 bottom-3 z-[60] mx-auto flex max-w-xl flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full bg-ink px-5 py-2.5 text-center text-xs text-white shadow-[0_12px_30px_-10px_rgba(0,0,0,0.5)]">
      <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em]">Demo data</span>
      <span>Fictional people and sample garment data.</span>
      <button type="button" onClick={exitDemo} className="font-semibold underline underline-offset-4">Exit demo</button>
      <Link href="/demo" className="font-semibold underline underline-offset-4">Demo guide</Link>
    </div>
  );
}
