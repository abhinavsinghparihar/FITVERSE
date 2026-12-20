import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MagneticButton } from "@/components/ui/MagneticButton";

export function FinalCta() {
  return (
    <section className="border-b border-border py-10 sm:py-14 lg:py-16">
      <div className="section-shell">
        <div className="relative isolate overflow-hidden rounded-[32px] bg-ink px-6 py-16 text-center text-white sm:px-10 sm:py-20 lg:py-28">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div className="soft-pulse absolute -top-32 left-1/4 h-[380px] w-[380px] rounded-full bg-accent/55 blur-[120px]" />
            <div className="absolute -bottom-40 right-1/5 h-[360px] w-[360px] rounded-full bg-[#8c6dff]/30 blur-[110px]" />
            <div className="halftone absolute inset-0 opacity-20 [mask-image:linear-gradient(to_bottom,black,transparent_80%)]" />
          </div>

          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/50">Your next purchase, sized right</p>
          <h2 className="mx-auto mt-5 max-w-4xl text-balance text-[clamp(2.6rem,6.6vw,6.1rem)] font-black leading-[0.9] tracking-[-0.055em] text-white">
            Stop guessing.
            <br />
            <span className="font-editorial font-normal text-accent-soft">Start with your Fit Passport.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-white/65">
            One private profile. Measurement-based matches. A fit memory that learns from every purchase.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-5">
            <MagneticButton
              href="/passport"
              className="btn bg-white px-7 py-4 text-sm font-semibold text-ink hover:bg-accent-soft"
            >
              Create My Fit Passport
              <ArrowUpRight size={16} />
            </MagneticButton>
            <Link href="/demo" className="btn border border-white/20 bg-white/5 px-7 py-4 text-sm text-white hover:bg-white/10">
              Try the live demo
            </Link>
          </div>

          <p className="mt-5 text-[11px] text-white/40">No sign-up needed for the demo. Sample data is labelled throughout.</p>
        </div>
      </div>
    </section>
  );
}
