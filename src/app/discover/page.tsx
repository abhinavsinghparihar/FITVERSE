import type { Metadata } from "next";
import { Suspense } from "react";
import { FinderView } from "@/components/fv/FinderView";

export const metadata: Metadata = {
  title: "Reverse Fit Finder",
  description: "Describe the fit you want in plain language. FITVERSE finds matching products and ranks them by compatibility with your Fit Passport.",
};

export default function DiscoverPage() {
  return (
    <Suspense fallback={null}>
      <FinderView />
    </Suspense>
  );
}
