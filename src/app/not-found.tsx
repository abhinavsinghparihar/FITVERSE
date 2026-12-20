import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

export default function NotFound() {
  return (
    <section className="relative isolate flex min-h-[80vh] items-center overflow-hidden pb-20 pt-28 sm:pt-32">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="soft-grid absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="absolute left-1/2 top-1/2 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-soft/70 blur-[130px]" />
      </div>
      <div className="section-shell text-center">
        <p className="eyebrow">Error 404</p>
        <p className="mt-6 text-[clamp(5rem,18vw,13rem)] font-black leading-[0.8] tracking-[-0.08em] text-foreground">
          4<span className="font-editorial font-normal text-accent">0</span>4
        </p>
        <h1 className="mx-auto mt-6 max-w-xl text-balance text-[clamp(1.8rem,3.6vw,2.8rem)] font-black leading-[1.02] tracking-[-0.04em] text-foreground">
          This fit is off the chart.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
          The page you were looking for does not exist, or the product link has changed. Let&apos;s get you back to something that fits.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/" className="btn-primary">
            <ArrowLeft size={15} />
            Back to home
          </Link>
          <Link href="/discover" className="btn-secondary">
            Browse demo products
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
