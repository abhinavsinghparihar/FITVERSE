"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useFamily } from "@/components/fv/FamilyProvider";
import { ThemeToggle } from "@/components/fv/ThemeToggle";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Brand sizes", href: "/brand-sizes" },
  { label: "Explore", href: "/explore" },
  { label: "Brands", href: "/brands" },
  { label: "Footwear", href: "/footwear" },
  { label: "Size translator", href: "/compare" },
  { label: "Reverse finder", href: "/discover" },
  { label: "Live demo", href: "/demo" },
  { label: "Contact", href: "/#contact" },
];

const MOBILE_LINKS = [
  { label: "Find my size", href: "/passport" },
  { label: "Brand size wall", href: "/brand-sizes" },
  { label: "Explore brands", href: "/brands" },
  { label: "Explore products", href: "/explore" },
  { label: "Footwear", href: "/footwear" },
  { label: "Size translator", href: "/compare" },
  { label: "Reverse finder", href: "/discover" },
  { label: "My dashboard", href: "/dashboard" },
  { label: "My family", href: "/family" },
  { label: "Live demo", href: "/demo" },
  { label: "Contact", href: "/#contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { hydrated, active: activeProfile, isDemo } = useFamily();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("fitverse:lock-scroll", { detail: true }));
    return () => {
      document.body.style.overflow = previousOverflow;
      window.dispatchEvent(new CustomEvent("fitverse:lock-scroll", { detail: false }));
    };
  }, [open]);

  const solid = scrolled || open;
  const primaryCtaLabel = "Find my size";

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-out",
          solid ? "border-b border-border bg-background/80 backdrop-blur-xl" : "border-b border-transparent bg-transparent",
        )}
      >
        <div className="section-shell flex h-[72px] items-center justify-between gap-4">
          <Link href="/" className="group inline-flex items-center gap-2.5" aria-label="FITVERSE home">
            <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-foreground transition-transform duration-500 group-hover:rotate-[-12deg]">
              <span className="h-2 w-2 rounded-full bg-accent-soft transition-colors group-hover:bg-accent" />
            </span>
            <span className="text-[15px] font-black uppercase tracking-[0.2em] text-foreground">Fitverse</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-5 xl:gap-6 lg:flex">
            {NAV_LINKS.map((link) => {
              const active = link.href === pathname;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn(
                    "link-underline text-[13px] font-medium tracking-[-0.01em]",
                    active ? "text-foreground" : "text-foreground/75 hover:text-foreground",
                  )}
                >
                  {link.label}
                  {active ? <span className="mb-[-2px] ml-1 inline-block h-1 w-1 rounded-full bg-accent" /> : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {hydrated && activeProfile ? (
              <Link
                href="/dashboard"
                className="hidden items-center gap-2 rounded-full border border-black/10 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground transition-colors hover:bg-white sm:inline-flex"
              >
                Dashboard
                {isDemo ? <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[9px] tracking-[0.12em] text-accent-strong">Demo</span> : null}
              </Link>
            ) : null}

            <Link
              href="/passport"
              className="hidden items-center gap-2 rounded-full bg-foreground px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-background transition-all duration-300 hover:bg-accent sm:inline-flex"
            >
              {primaryCtaLabel}
              <ArrowUpRight size={13} strokeWidth={2.2} />
            </Link>

            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-background/60 text-foreground lg:hidden"
            >
              {open ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-40 flex min-h-dvh flex-col overflow-y-auto bg-background/95 px-5 pb-8 pt-[92px] backdrop-blur-2xl lg:hidden"
          >
            <div className="pointer-events-none absolute inset-0 dot-grid opacity-25" />
            <div className="relative flex flex-1 flex-col">
              <p className="eyebrow mb-6">Menu / 2026</p>
              <nav aria-label="Mobile" className="flex flex-col">
                {MOBILE_LINKS.map((link, index) => (
                  <motion.div
                    key={link.label}
                    initial={{ opacity: 0, y: 26 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, delay: 0.05 + index * 0.05, ease: [0.16, 1, 0.3, 1] }}
                    className="border-b border-border"
                  >
                    <Link
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between py-4 text-[clamp(2rem,9vw,2.9rem)] font-bold leading-none tracking-[-0.045em] text-foreground"
                    >
                      {link.label}
                      <ArrowUpRight size={24} className="text-muted" />
                    </Link>
                  </motion.div>
                ))}
              </nav>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="mt-auto pt-10"
              >
                <Link href="/passport" onClick={() => setOpen(false)} className="btn-primary w-full">
                  {primaryCtaLabel}
                  <ArrowUpRight size={16} />
                </Link>
                <p className="mt-4 text-center text-xs leading-relaxed text-muted">
                  One body. Every brand. Sample data is labelled throughout the demo.
                </p>
              </motion.div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
