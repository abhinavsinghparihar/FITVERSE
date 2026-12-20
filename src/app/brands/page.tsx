import type { Metadata } from "next";
import { BrandsView } from "@/components/fv/BrandsView";

export const metadata: Metadata = {
  title: "Brands",
  description: "Supported brands and the verification status of their size data. Sample data is always labelled.",
};

export default function BrandsPage() {
  return <BrandsView />;
}
