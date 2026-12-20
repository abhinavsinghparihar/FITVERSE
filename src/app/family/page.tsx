import type { Metadata } from "next";
import { FamilyView } from "@/components/fv/FamilyView";

export const metadata: Metadata = {
  title: "My Family",
  description: "Manage private Fit Passports for yourself and your family: add, edit, export or delete profiles.",
};

export default function FamilyPage() {
  return <FamilyView />;
}
