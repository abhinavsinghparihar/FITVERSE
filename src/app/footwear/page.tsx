import type { Metadata } from "next";
import { Suspense } from "react";
import { FootwearView } from "@/components/fv/FootwearView";

export const metadata: Metadata = {
  title: "Footwear sizing",
  description: "Find your shoe size from your foot length and width. India/UK, US and EU sizes, kept separate from clothing sizing.",
};

export default function FootwearPage() {
  return (
    <Suspense fallback={null}>
      <FootwearView />
    </Suspense>
  );
}
