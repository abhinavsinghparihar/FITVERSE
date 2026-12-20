import type { Metadata } from "next";
import { ReverseFitFinder } from "@/components/ReverseFitFinder";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Reverse Fit Finder (classic)",
  description:
    "Describe the fit you want in plain language. FITVERSE finds matching demo products and ranks them by your fit compatibility.",
};

export default function DiscoverPage() {
  return <ReverseFitFinder />;
}
