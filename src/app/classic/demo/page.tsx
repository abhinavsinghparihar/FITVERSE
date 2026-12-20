import type { Metadata } from "next";
import { DemoExperience } from "@/components/DemoExperience";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Live Demo (classic)",
  description:
    "Explore FITVERSE without registering. See the sample Fit Passport, brand size comparisons, product recommendations, Fit Memory and Reverse Fit Finder in action.",
};

export default function DemoPage() {
  return <DemoExperience />;
}
