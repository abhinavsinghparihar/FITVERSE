import type { Metadata } from "next";
import { Suspense } from "react";
import { PassportWizard } from "@/components/fv/PassportWizard";

export const metadata: Metadata = {
  title: "Create your Fit Passport",
  description: "Measure once, reuse everywhere. Create a private Fit Passport for yourself or your family in about a minute.",
};

export default function PassportPage() {
  return (
    <Suspense fallback={null}>
      <PassportWizard />
    </Suspense>
  );
}
