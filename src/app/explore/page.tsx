import type { Metadata } from "next";
import { Suspense } from "react";
import { ExploreView } from "@/components/fv/ExploreView";

export const metadata: Metadata = {
  title: "Explore products",
  description: "Browse men's, women's, kids' and unisex products ranked by how well they match your Fit Passport.",
};

export default function ExplorePage() {
  return (
    <Suspense fallback={null}>
      <ExploreView />
    </Suspense>
  );
}
