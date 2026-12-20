import { ArrowUpRight, Mail } from "lucide-react";
import { CONTACT_LINKS } from "@/data/contact";
import { GithubIcon, LinkedinIcon } from "@/components/ui/SocialIcons";
import { Reveal } from "@/components/ui/Reveal";

export function ContactSection() {
  return (
    <section id="contact" className="scroll-mt-24 border-b border-border py-20 sm:py-24 lg:py-32">
      <div className="section-shell">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <p className="eyebrow">Contact</p>
            <h2 className="display mt-4 text-balance text-[clamp(2.3rem,4.8vw,4.4rem)]">
              Built by a person.
              <br />
              <span className="font-editorial font-normal text-accent">Say hello.</span>
            </h2>
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-muted">
              Questions about the size engine, the data model or the AWS architecture? Reach out — the code and the
              reasoning are open to review.
            </p>
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {CONTACT_LINKS.map((link, index) => (
              <li key={link.id}>
                <Reveal delay={index * 0.08} className="h-full">
                  <a
                    href={link.url}
                    {...(link.id === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                    className="group flex h-full min-h-[220px] flex-col justify-between rounded-[24px] border border-black/10 bg-card p-6 shadow-[0_1px_2px_rgba(10,10,10,0.04)] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-accent/40 hover:shadow-[0_18px_40px_-20px_rgba(76,61,245,0.35)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                    aria-label={link.id === "email" ? `Send an email to ${link.handle}` : `${link.label} profile, opens in a new tab`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-white transition-colors duration-300 group-hover:bg-accent">
                        {link.id === "github" ? <GithubIcon size={22} /> : link.id === "email" ? <Mail size={22} /> : <LinkedinIcon size={22} />}
                      </span>
                      <ArrowUpRight
                        size={20}
                        className="text-muted transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
                      />
                    </div>
                    <div className="mt-10">
                      <p className="text-2xl font-black tracking-[-0.04em] text-foreground">{link.label}</p>
                      <p className="mt-1 break-all text-sm font-medium text-accent">{link.handle}</p>
                      <p className="mt-3 text-[13px] leading-relaxed text-muted">{link.blurb}</p>
                    </div>
                  </a>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
