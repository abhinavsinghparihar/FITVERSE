import Link from "next/link";
import { ArrowUpRight, Mail, ShieldCheck } from "lucide-react";
import { CONTACT_LINKS } from "@/data/contact";
import { GithubIcon, LinkedinIcon } from "@/components/ui/SocialIcons";

const DIRECTORY = [
  {
    heading: "Product",
    links: [
      { label: "Fit Passport", href: "/passport" },
      { label: "Reverse Fit Finder", href: "/discover" },
      { label: "Size Translator", href: "/compare" },
      { label: "Live demo", href: "/demo" },
      { label: "Dashboard", href: "/dashboard" },
    ],
  },
  {
    heading: "Explore",
    links: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "Smart recommendations", href: "/#engine" },
      { label: "Fit Memory", href: "/#memory" },
      { label: "Supported brands", href: "/#brands" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    heading: "Trust",
    links: [
      { label: "Privacy & data", href: "/privacy" },
      { label: "Why FITVERSE", href: "/#why" },
      { label: "Sample profile", href: "/demo" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="section-shell py-14 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5" aria-label="FITVERSE home">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground">
                <span className="h-2 w-2 rounded-full bg-accent-soft" />
              </span>
              <span className="text-[15px] font-black uppercase tracking-[0.2em] text-foreground">Fitverse</span>
            </Link>
            <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-muted">
              Universal clothing fit intelligence. One private Fit Passport, measurement-based size matches, and a memory that learns from how clothes actually fit you.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/60 px-3.5 py-2 text-xs text-muted">
              <ShieldCheck size={14} className="text-accent" />
              Local-first demo. Measurements stay in this browser.
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-7">
            {DIRECTORY.map((column) => (
              <div key={column.heading}>
                <p className="label-xs">{column.heading}</p>
                <ul className="mt-5 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="group inline-flex items-center gap-1 text-sm text-foreground/75 transition-colors hover:text-foreground"
                      >
                        {link.label}
                        <ArrowUpRight size={12} className="opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div>
              <p className="label-xs">Connect</p>
              <ul className="mt-5 space-y-3">
                {CONTACT_LINKS.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.url}
                      {...(link.id === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                      className="group inline-flex items-center gap-2 text-sm text-foreground/75 transition-colors hover:text-foreground"
                    >
                      {link.id === "github" ? <GithubIcon size={14} /> : link.id === "email" ? <Mail size={14} /> : <LinkedinIcon size={14} />}
                      {link.label}
                      <ArrowUpRight size={12} className="opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100" />
                    </a>
                  </li>
                ))}
                <li>
                  <Link href="/#contact" className="text-sm text-foreground/75 transition-colors hover:text-foreground">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 border-t border-border pt-6">
          <p className="text-xs leading-relaxed text-muted">
            FITVERSE is an independent hackathon prototype. Brand names identify sizing systems for comparison only. FITVERSE is not affiliated with, endorsed by or partnered with any brand shown. All current garment measurements and brand charts are sample demo data, not official size charts.
          </p>
          <div className="mt-5 flex flex-col gap-2 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} FITVERSE. One Body. Every Brand.</p>
            <p>Built for measurement-based fit.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
