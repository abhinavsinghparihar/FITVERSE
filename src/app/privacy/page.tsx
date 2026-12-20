import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, LockKeyhole, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy & data",
  description:
    "How FITVERSE handles body measurements, Fit Memory and local demo data. Privacy-first by design, with an AWS deployment path documented.",
};

const SECTIONS = [
  {
    number: "01",
    title: "What FITVERSE collects",
    body: [
      "When you create a Fit Passport, FITVERSE stores your height, weight, the measurements you choose to add (chest, waist, hip, shoulder width and inseam), your preferred fit and the categories you want to fit.",
      "When you use the app, it also stores products you save, feedback you submit to Fit Memory, and the product recommendations you open. In the local demo, FITVERSE does not ask for your name, email address, phone number or payment details.",
      "Weight is kept for your reference only. FITVERSE never uses weight to guess chest, waist or any other body measurement.",
    ],
  },
  {
    number: "02",
    title: "Where your data lives in this demo",
    body: [
      "This prototype runs in local-first mode. Your Fit Passport, saved products, Fit Memory entries and recent recommendations are written only to your browser's local storage on this device. The FITVERSE app does not send those fields to a FITVERSE server.",
      "Because a website still has to load, the hosting layer may process standard technical request information such as your IP address and browser type. This demo includes no analytics, advertising pixels or third-party tracking scripts.",
      "If you share a device or browser, anyone using that browser profile could open your dashboard. Use the delete controls when you finish, or use a private window.",
    ],
  },
  {
    number: "03",
    title: "How Fit Memory uses feedback",
    body: [
      "Feedback such as “chest ran tight” is converted into a small adjustment of your future fit target for similar garments. It is not used for advertising, profiling or any purpose outside your own recommendations.",
      "Fit Memory never changes your actual body measurements. Adjustments are weighted by garment category and fit similarity, then capped so a single review cannot dominate your profile. Every adjustment is shown in plain language, and you can edit or delete each entry.",
    ],
  },
  {
    number: "04",
    title: "Your controls",
    body: [
      "Open your dashboard to export a JSON copy of your workspace, edit or delete individual Fit Memory entries, or delete all local FITVERSE data. Deleting local data is immediate and cannot be undone.",
      "You can also remove local data by clearing site data for this domain in your browser settings.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <section className="relative isolate overflow-hidden pb-20 pt-28 sm:pt-32 lg:pb-28 lg:pt-36">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="soft-grid absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_52%)]" />
        <div className="absolute -right-36 top-12 h-[440px] w-[440px] rounded-full bg-accent-soft/70 blur-[130px]" />
      </div>

      <div className="section-shell">
        <Link href="/" className="link-underline text-xs text-muted">
          <ArrowLeft size={13} />
          Back to FITVERSE
        </Link>

        <div className="mt-7 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow">Privacy &amp; data</p>
            <h1 className="display mt-5 text-balance text-[clamp(2.8rem,6vw,5.6rem)]">
              Privacy, <span className="font-editorial font-normal text-accent">plainly.</span>
            </h1>
          </div>
          <div className="lg:col-span-4">
            <p className="max-w-md text-[15px] leading-relaxed text-muted lg:ml-auto">
              Body measurements are sensitive. FITVERSE is built to collect the minimum it needs, keep it private, and give you direct control over it.
            </p>
          </div>
        </div>

        <div className="mt-9 grid gap-4 rounded-[28px] border border-accent/20 bg-accent-soft/50 p-5 sm:grid-cols-3 sm:p-6">
          {[
            { icon: LockKeyhole, title: "Local-first demo", copy: "Your passport, saved products and Fit Memory stay in this browser." },
            { icon: ShieldCheck, title: "No selling body data", copy: "No analytics, advertising pixels or third-party tracking scripts." },
            { icon: Check, title: "You stay in control", copy: "Export, edit or delete your data from the dashboard at any time." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-accent">
                  <Icon size={16} />
                </span>
                <div>
                  <p className="text-sm font-semibold tracking-[-0.01em] text-foreground">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{item.copy}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-9 lg:col-span-8">
            {SECTIONS.map((section) => (
              <div key={section.number} className="border-t border-border pt-6">
                <div className="flex items-baseline gap-4">
                  <span className="text-[11px] font-semibold tabular-nums tracking-[0.18em] text-accent">{section.number}</span>
                  <h2 className="text-[24px] font-bold leading-tight tracking-[-0.035em] text-foreground sm:text-[28px]">{section.title}</h2>
                </div>
                <div className="mt-4 space-y-3 pl-0 sm:pl-9">
                  {section.body.map((paragraph) => (
                    <p key={paragraph} className="max-w-3xl text-[15px] leading-relaxed text-muted">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <aside className="space-y-5 lg:col-span-4">
            <div className="card p-5 sm:p-6">
              <p className="eyebrow">AWS deployment path</p>
              <h2 className="mt-2 text-[22px] font-bold leading-tight tracking-[-0.035em] text-foreground">Built for private accounts</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                The included AWS infrastructure is prepared but not deployed in this local demo. When you deploy it, the privacy model changes as follows:
              </p>
              <ul className="mt-4 space-y-3 border-t border-border pt-4 text-xs leading-relaxed text-muted">
                {[
                  "Amazon Cognito handles sign-in. Passwords never touch FITVERSE code.",
                  "DynamoDB stores each profile under the signed-in user's ID, with encryption at rest and point-in-time recovery enabled.",
                  "API Gateway uses a Cognito authorizer. AWS Lambda reads only the caller's profile.",
                  "Amazon S3 stores product images with public access blocked. AWS credentials stay in IAM roles, never in frontend code.",
                  "Feedback and profile deletion endpoints are part of the per-user API. The local dashboard already demonstrates the same controls.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check size={13} className="mt-0.5 shrink-0 text-accent" strokeWidth={2.4} />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-4 rounded-[16px] bg-background px-3.5 py-3 text-[11px] leading-relaxed text-muted">
                Current status: local demo only. No AWS resources are created by visiting this site. See <span className="font-medium text-foreground">docs/AWS_DEPLOYMENT.md</span> in the repository.
              </p>
            </div>

            <div className="rounded-[24px] bg-ink p-5 text-white sm:p-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">Not a medical service</p>
              <p className="mt-3 text-sm leading-relaxed text-white/70">
                FITVERSE is a clothing fit aid. It is not a medical device, body-composition tool or official brand sizing service. Current product data is sample demo data, not official brand charts.
              </p>
              <Link href="/dashboard#privacy-settings" className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-white underline underline-offset-4">
                Open privacy controls
                <ArrowUpRight size={13} />
              </Link>
            </div>
          </aside>
        </div>

        <p className="mt-12 border-t border-border pt-6 text-[11px] text-muted">Last updated: 18 December 2026 · FITVERSE hackathon prototype</p>
      </div>
    </section>
  );
}
