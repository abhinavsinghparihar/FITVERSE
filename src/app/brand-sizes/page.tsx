import type { Metadata } from "next";
import { BrandSizeWall } from "@/components/fv/BrandSizeWall";

export const metadata: Metadata = {
  title: "Brand Size Wall",
  description: "Enter the size you wear in one brand and see your size in 25 brands. Tap a brand to see what to buy. Sample demo data.",
};

export default function BrandSizesPage() {
  return (
    <div className="pt-16">
      <BrandSizeWall standalone />
    </div>
  );
}
