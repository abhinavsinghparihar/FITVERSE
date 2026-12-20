import type { Metadata } from "next";
import { DashboardView } from "@/components/fv/DashboardView";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your Fit Passport, family profiles, recommended sizes, saved products, Fit Memory and privacy settings.",
};

export default function DashboardPage() {
  return <DashboardView />;
}
