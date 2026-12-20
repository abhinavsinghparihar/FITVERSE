import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Hero } from "@/components/landing/Hero";
import { CategoryCards } from "@/components/landing/CategoryCards";
import { BrandSizeWall } from "@/components/fv/BrandSizeWall";
import { BrandMarquee } from "@/components/landing/BrandMarquee";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { BrandComparePreview } from "@/components/landing/BrandComparePreview";
import { SmartRecommendation } from "@/components/landing/SmartRecommendation";
import { FitMemorySection } from "@/components/landing/FitMemorySection";
import { SupportedBrands } from "@/components/landing/SupportedBrands";
import { WhyFitverse } from "@/components/landing/WhyFitverse";
import { Lookbook } from "@/components/landing/Lookbook";
import { ContactSection } from "@/components/landing/ContactSection";
import { FinalCta } from "@/components/landing/FinalCta";
import { FaqAccordion } from "@/components/FaqAccordion";

export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoryCards />
      <BrandSizeWall />
      <BrandMarquee />
      <HowItWorks />
      <BrandComparePreview />
      <SmartRecommendation />
      <FitMemorySection />
      <SupportedBrands />
      <Lookbook />
      <WhyFitverse />

      <section id="faq" className="scroll-mt-24 border-b border-border py-20 sm:py-24 lg:py-32">
        <div className="section-shell grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
            <p className="eyebrow">FAQ</p>
            <h2 className="display mt-4 text-balance text-[clamp(2.3rem,4.4vw,4.1rem)]">
              Good questions.
              <br />
              <span className="font-editorial font-normal text-accent">Clear answers.</span>
            </h2>
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-muted">
              FITVERSE is built on trust. If something here is an estimate, a demo value or a limitation, we say so.
            </p>
            <div className="mt-7 flex flex-wrap gap-4">
              <Link href="/demo" className="link-underline text-sm">
                Open the live demo
                <ArrowUpRight size={13} />
              </Link>
              <Link href="/privacy" className="link-underline text-sm">
                Privacy notes
                <ArrowUpRight size={13} />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-8">
            <FaqAccordion />
          </div>
        </div>
      </section>

      <ContactSection />
      <FinalCta />
    </>
  );
}
