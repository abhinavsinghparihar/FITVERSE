import type { Metadata } from "next";
import { DashboardView } from "@/components/DashboardView";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Dashboard (classic)",
  description:
    "Your FITVERSE dashboard: Fit Passport summary, recent recommendations, Fit Memory, saved products, brand comparison and privacy controls.",
};

export default function DashboardPage() {
  return <DashboardView />;
}
