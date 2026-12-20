import type { Metadata } from "next";
import { SizeTranslator } from "@/components/SizeTranslator";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Size Translator (classic)",
  description:
    "Compare clothing sizes between brands using garment measurements. See chest, shoulder and length differences and a compatibility score.",
};

export default function ComparePage() {
  return <SizeTranslator />;
}
