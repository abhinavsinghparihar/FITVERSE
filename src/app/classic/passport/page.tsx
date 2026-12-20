import type { Metadata } from "next";
import { PassportWizard } from "@/components/PassportWizard";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Fit Passport (classic)",
  description:
    "Create your private FITVERSE Fit Passport. Add body measurements, choose your preferred fit and get measurement-based size recommendations.",
};

export default function PassportPage() {
  return <PassportWizard />;
}
