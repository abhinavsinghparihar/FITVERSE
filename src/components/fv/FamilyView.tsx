"use client";

import { useFamily } from "./FamilyProvider";
import { FamilyGrid } from "./FamilyGrid";
import { EmptyPassport, PageHeader } from "./ui";
import { MAX_MEMBERS } from "@/lib/universal/store";

export function FamilyView() {
  const { hydrated, members, isDemo } = useFamily();
  if (!hydrated) return null;
  return (
    <div className="pb-24">
      <PageHeader eyebrow={isDemo ? "My Family · DEMO DATA" : "My Family"} title="One account," accent="every Fit Passport.">
        Each person has their own measurements, preferred fit, recommendations, saved products and Fit Memory. Children&rsquo;s profiles stay private and never change automatically with age.
      </PageHeader>
      <div className="section-shell mt-8">
        {members.length === 0 ? <EmptyPassport text="Start your family with your own Fit Passport." /> : <FamilyGrid />}
        <p className="mt-6 text-xs text-muted">Up to {MAX_MEMBERS} profiles per account.</p>
      </div>
    </div>
  );
}
