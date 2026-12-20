import type { Metadata } from "next";
import { Suspense } from "react";
import { TranslatorView } from "@/components/fv/TranslatorView";

export const metadata: Metadata = {
  title: "Size Translator",
  description: "Compare sizes across brands using garment measurements. Identical labels never mean identical fit.",
};

export default function ComparePage() {
  return (
    <Suspense fallback={null}>
      <TranslatorView />
    </Suspense>
  );
}
