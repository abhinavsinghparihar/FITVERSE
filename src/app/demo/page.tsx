import type { Metadata } from "next";
import { DemoView } from "@/components/fv/DemoView";

export const metadata: Metadata = {
  title: "Live Demo",
  description: "Explore FITVERSE in 30 seconds: men's, women's, kids' and unisex passports, brand comparison, Fit Memory, Reverse Fit Finder and footwear sizing. All sample records are marked DEMO DATA.",
};

export default function DemoPage() {
  return <DemoView />;
}
