import type { Metadata } from "next";
import { GrowthView } from "@/components/fv/GrowthView";

export const metadata: Metadata = {
  title: "Kids Growth Tracker",
  description: "Record your child's measurements over time and update their Fit Passport when you choose to.",
};

export default function GrowthPage() {
  return <GrowthView />;
}
