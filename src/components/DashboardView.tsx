"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Clock,
  Download,
  History,
  Info,
  LockKeyhole,
  LogOut,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { BrandFitTable } from "@/components/BrandFitTable";
import { useFitverse } from "@/components/providers/FitverseProvider";
import { BrandMark } from "@/components/ui/BrandMark";
import { GarmentVisual } from "@/components/ui/GarmentVisual";
import { BRAND_MAP } from "@/data/brands";
import { PRODUCT_MAP } from "@/data/products";
import { recommendSize } from "@/lib/engine";
import {
  CATEGORY_FOCUS_LABELS,
  FIT_LABELS,
  formatMeasurement,
  profileCompleteness,
} from "@/lib/profile";
import {
  TOP_CATEGORIES,
  type FitFeedbackValues,
  type FitMemoryEntry,
  type LengthFeel,
  type Product,
  type Tightness,
} from "@/lib/types";
import { cn, formatShortDate, titleCase } from "@/lib/utils";

const TIGHTNESS_OPTIONS: Array<{ value: Tightness; label: string }> = [
  { value: "too-tight", label: "Too tight" },
  { value: "perfect", label: "Perfect" },
  { value: "too-loose", label: "Too loose" },
];

const LENGTH_OPTIONS: Array<{ value: LengthFeel; label: string }> = [
  { value: "too-short", label: "Too short" },
  { value: "perfect", label: "Perfect" },
  { value: "too-long", label: "Too long" },
];

const FEEDBACK_LABELS: Record<string, string> = {
  "too-tight": "Too tight",
  "too-loose": "Too loose",
  perfect: "Perfect",
  "too-short": "Too short",
  "too-long": "Too long",
};

type DraftKey = "chest" | "shoulders" | "length" | "waist";

function feedbackSummary(entry: FitMemoryEntry): Array<{ label: string; value: string; negative: boolean }> {
  const rows: Array<[string, string | undefined]> = TOP_CATEGORIES.includes(entry.category)
    ? [
        ["Chest", entry.feedback.chest],
        ["Shoulders", entry.feedback.shoulders],
        ["Length", entry.feedback.length],
      ]
    : [
        ["Waist", entry.feedback.waist],
        ["Length / inseam", entry.feedback.length],
      ];
  return rows
    .filter((row): row is [string, string] => Boolean(row[1]))
    .map(([label, value]) => ({
      label,
      value: FEEDBACK_LABELS[value] ?? value,
      negative: value.includes("too-"),
    }));
}

function FitMemoryEditor({
  entry,
  onSave,
  onCancel,
}: {
  entry: FitMemoryEntry;
  onSave: (feedback: FitFeedbackValues) => void;
  onCancel: () => void;
}) {
  const isTop = TOP_CATEGORIES.includes(entry.category);
  const [values, setValues] = useState<Record<string, string>>({
    chest: entry.feedback.chest ?? "perfect",
    shoulders: entry.feedback.shoulders ?? "perfect",
    length: entry.feedback.length ?? "perfect",
    waist: entry.feedback.waist ?? "perfect",
  });

  const rows: Array<{ key: DraftKey; label: string; options: Array<{ value: string; label: string }> }> = isTop
    ? [
        { key: "chest", label: "Chest", options: TIGHTNESS_OPTIONS },
        { key: "shoulders", label: "Shoulders", options: TIGHTNESS_OPTIONS },
        { key: "length", label: "Length", options: LENGTH_OPTIONS },
      ]
    : [
        { key: "waist", label: "Waist", options: TIGHTNESS_OPTIONS },
        { key: "length", label: "Length / inseam", options: LENGTH_OPTIONS },
      ];

  const handleSave = () => {
    const feedback: FitFeedbackValues = isTop
      ? {
          chest: values.chest as Tightness,
          shoulders: values.shoulders as Tightness,
          length: values.length as LengthFeel,
        }
      : {
          waist: values.waist as Tightness,
          length: values.length as LengthFeel,
        };
    onSave(feedback);
  };

  return (
    <div className="mt-4 rounded-[18px] border border-accent/20 bg-white p-4">
      <p className="text-xs font-semibold text-foreground">Edit this feedback</p>
      <p className="mt-1 text-[11px] leading-relaxed text-muted">
        Changes apply to future recommendations for similar garments. Your body measurements stay the same.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => (
          <label key={row.key} className="block">
            <span className="label-xs">{row.label}</span>
            <select
              value={values[row.key]}
              onChange={(event) => setValues((current) => ({ ...current, [row.key]: event.target.value }))}
              className="select-base mt-1.5 py-2.5 text-xs"
            >
              {row.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="btn-secondary btn-sm">
          Cancel
        </button>
        <button type="button" onClick={handleSave} className="btn-primary btn-sm">
          <Check size={13} />
          Save changes
        </button>
      </div>
    </div>
  );
}

export function DashboardView() {
  const router = useRouter();
  const {
    hydrated,
    isDemo,
    workspace,
    activeProfile,
    enterDemo,
    exitDemo,
    resetDemo,
    toggleSaved,
    updateFeedback,
    deleteFeedback,
    clearRecentRecommendations,
    exportData,
    deleteAllData,
  } = useFitverse();

  const [editingId, setEditingId] = useState<string | null>(null);

  const profile = activeProfile;
  const fitMemory = workspace.fitMemory;

  const savedProducts = useMemo<Product[]>(
    () => workspace.savedProductIds.map((id) => PRODUCT_MAP[id]).filter((product): product is Product => Boolean(product)),
    [workspace.savedProductIds],
  );

  const savedWithRecommendations = useMemo(() => {
    if (!profile) return [];
    return savedProducts.map((product) => ({
      product,
      recommendation: recommendSize(profile, product, fitMemory),
    }));
  }, [profile, savedProducts, fitMemory]);

  const recentItems = useMemo(() => {
    return workspace.recentRecommendations
      .map((recent) => ({ recent, product: PRODUCT_MAP[recent.productId] }))
      .filter((item): item is { recent: (typeof workspace.recentRecommendations)[number]; product: Product } => Boolean(item.product))
      .slice(0, 4);
  }, [workspace.recentRecommendations]);

  if (!hydrated) {
    return (
      <section className="section-shell pb-24 pt-32 lg:pt-36">
        <div className="h-[520px] animate-pulse rounded-[32px] border border-border bg-white/60" />
      </section>
    );
  }

  if (!profile) {
    return (
      <section className="relative isolate overflow-hidden pb-20 pt-28 sm:pt-32 lg:pb-28 lg:pt-36">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="soft-grid absolute inset-0 opacity-45 [mask-image:linear-gradient(to_bottom,black,transparent_65%)]" />
          <div className="absolute -right-36 top-12 h-[460px] w-[460px] rounded-full bg-accent-soft/75 blur-[130px]" />
        </div>
        <div className="section-shell">
          <div className="card overflow-hidden">
            <div className="grid lg:grid-cols-12">
              <div className="p-7 sm:p-10 lg:col-span-7 lg:p-14">
                <p className="eyebrow">Your dashboard</p>
                <h1 className="display mt-5 text-balance text-[clamp(2.7rem,5.5vw,4.9rem)]">
                  No passport yet.
                  <br />
                  <span className="font-editorial font-normal text-accent">Let&apos;s fix your fit.</span>
                </h1>
                <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted">
                  Your dashboard holds one passport, every brand match, saved pieces and the Fit Memory you build from real purchases.
                </p>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
                  Create yours in about 90 seconds, or open the sample dashboard to see how everything works with demo data first.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link href="/passport" className="btn-primary">
                    Create my Fit Passport
                    <ArrowUpRight size={15} />
                  </Link>
                  <button type="button" onClick={enterDemo} className="btn-secondary">
                    Open sample dashboard
                  </button>
                </div>
                <p className="mt-5 text-[11px] text-muted">No account needed · stored in this browser · delete anytime</p>
              </div>

              <div className="relative isolate overflow-hidden bg-ink p-7 text-white sm:p-10 lg:col-span-5 lg:p-12">
                <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                  <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-accent/45 blur-[90px]" />
                  <div className="dot-grid absolute inset-0 opacity-[0.1]" />
                </div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">What you unlock</p>
                <ul className="mt-7 space-y-5">
                  {[
                    "Personal size on every product page",
                    "A live brand-by-brand comparison",
                    "Fit Memory that adjusts from feedback",
                    "Export and delete controls you own",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm leading-snug text-white/80">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-accent-soft">
                        <Check size={12} strokeWidth={2.4} />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-10 rounded-[20px] border border-white/10 bg-white/[0.05] p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">Sample profile</p>
                  <p className="mt-2 text-sm text-white/75">167 cm · chest 90 cm · waist 76 cm · regular fit</p>
                  <button
                    type="button"
                    onClick={enterDemo}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-accent-soft underline underline-offset-4"
                  >
                    Explore with this sample passport
                    <ArrowUpRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const completeness = profileCompleteness(profile);
  const isSample = Boolean(profile.isSample);

  const measurementItems = [
    { label: "Height", value: formatMeasurement(profile.heightCm) },
    { label: "Weight", value: `${profile.weightKg} kg` },
    { label: "Chest", value: profile.chestCm !== undefined ? formatMeasurement(profile.chestCm) : "Not added" },
    { label: "Waist", value: profile.waistCm !== undefined ? formatMeasurement(profile.waistCm) : "Not added" },
    { label: "Shoulder", value: profile.shoulderCm !== undefined ? formatMeasurement(profile.shoulderCm) : "Not added" },
    { label: "Hip", value: profile.hipCm !== undefined ? formatMeasurement(profile.hipCm) : "Not added" },
    { label: "Inseam", value: profile.inseamCm !== undefined ? formatMeasurement(profile.inseamCm) : "Not added" },
  ];

  const handleDeleteAll = () => {
    const message = isDemo
      ? "Delete all local FITVERSE data, including this sample workspace? The demo records will be cleared from this browser."
      : "Delete your Fit Passport, saved products and all Fit Memory from this browser? This cannot be undone.";
    if (!window.confirm(message)) return;
    deleteAllData();
    router.push("/");
  };

  const handleDeleteFeedback = (entry: FitMemoryEntry) => {
    if (!window.confirm(`Delete this feedback for ${entry.productName}? Future recommendations will recalculate.`)) return;
    if (editingId === entry.id) setEditingId(null);
    deleteFeedback(entry.id);
  };

  const handleExitDemo = () => {
    exitDemo();
    router.push("/");
  };

  return (
    <section className="relative isolate overflow-hidden pb-20 pt-28 sm:pt-32 lg:pb-28 lg:pt-36">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="soft-grid absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_48%)]" />
        <div className="absolute -right-36 top-10 h-[440px] w-[440px] rounded-full bg-accent-soft/65 blur-[130px]" />
      </div>

      <div className="section-shell">
        <div className="flex flex-col gap-6 border-b border-border pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="eyebrow">Dashboard</p>
              {isDemo ? (
                <span className="chip-accent text-[10px]">
                  <Sparkles size={11} />
                  Sample workspace
                </span>
              ) : (
                <span className="chip text-[10px]">
                  <LockKeyhole size={11} />
                  Private local workspace
                </span>
              )}
            </div>
            <h1 className="display mt-4 text-[clamp(2.7rem,5.6vw,5rem)]">
              Your fit, in <span className="font-editorial font-normal text-accent">one place.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
              A living summary of your passport, your matches and what your purchases have taught FITVERSE about how clothes fit you.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/passport" className="btn-primary btn-sm">
              <Pencil size={14} />
              Edit passport
            </Link>
            <Link href="/discover" className="btn-secondary btn-sm bg-white">
              Find something
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>

        {isDemo ? (
          <div className="mt-5 flex flex-col gap-4 rounded-[22px] border border-accent/20 bg-accent-soft/45 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-accent">
                <Sparkles size={16} />
              </span>
              <div>
                <p className="text-sm font-semibold tracking-[-0.01em] text-foreground">You are exploring the sample workspace.</p>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
                  The profile, feedback entry, saved pieces and recent matches here are sample data. Everything you add stays in this browser and is labelled as a sample record.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link href="/passport" className="btn-primary btn-sm">
                Create my own
              </Link>
              <button type="button" onClick={resetDemo} className="btn-secondary btn-sm bg-white">
                <RotateCcw size={13} />
                Reset sample
              </button>
              <button type="button" onClick={handleExitDemo} className="btn-secondary btn-sm bg-white">
                <LogOut size={13} />
                Exit demo
              </button>
            </div>
          </div>
        ) : null}

        <nav aria-label="Dashboard sections" className="mt-6 flex gap-2 overflow-x-auto pb-1">
          {[
            { label: "Overview", href: "#overview" },
            { label: "Fit Memory", href: "#fit-memory" },
            { label: "Saved", href: "#saved" },
            { label: "Brand compare", href: "#compare" },
            { label: "Privacy & data", href: "#privacy-settings" },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-full border border-black/10 bg-white/60 px-4 py-2 text-xs font-medium text-muted transition-colors hover:border-black/25 hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div id="overview" className="scroll-mt-28 mt-7 grid gap-5 lg:grid-cols-12">
          <div className="relative isolate overflow-hidden rounded-[28px] bg-ink p-6 text-white sm:p-7 lg:col-span-5">
            <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
              <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-accent/45 blur-[90px]" />
              <div className="dot-grid absolute inset-0 opacity-[0.1]" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/50">Fit Passport</p>
              <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/80">
                {isSample ? "Sample profile" : "Your measurements"}
              </span>
            </div>

            <h2 className="mt-5 text-[28px] font-bold leading-tight tracking-[-0.035em] text-white">
              The numbers behind every match.
            </h2>

            <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-white/10 pt-5 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {measurementItems.map((item) => (
                <div key={item.label}>
                  <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/45">{item.label}</dt>
                  <dd className={cn("mt-1 text-[18px] font-semibold leading-none tracking-[-0.03em]", item.value === "Not added" ? "text-white/35" : "text-white")}>
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-5">
              <span className="rounded-full bg-accent px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                {FIT_LABELS[profile.fitPreference]} fit
              </span>
              <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[10px] font-medium text-white/70">
                Focus: {CATEGORY_FOCUS_LABELS[profile.categoryFocus]}
              </span>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-[10px] text-white/50">
                <span>Profile completeness</span>
                <span className="font-semibold tabular-nums text-white/80">{completeness}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-accent-soft transition-all duration-700" style={{ width: `${completeness}%` }} />
              </div>
              <p className="mt-2.5 text-[11px] leading-relaxed text-white/45">
                {profile.hipCm === undefined || profile.inseamCm === undefined
                  ? "Hip and/or inseam are missing, so bottoms use waist-led estimates with lower confidence."
                  : "All measurements are present for both tops and bottoms."}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <Link href="/passport" className="inline-flex items-center gap-1.5 text-xs font-medium text-white underline underline-offset-4">
                <Pencil size={13} />
                Edit Fit Passport
              </Link>
              <Link href="/compare" className="inline-flex items-center gap-1.5 text-xs text-white/60 transition-colors hover:text-white">
                Compare brands
                <ArrowUpRight size={13} />
              </Link>
            </div>
          </div>

          <div className="card flex flex-col p-5 sm:p-6 lg:col-span-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">Recent recommendations</p>
                <h2 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.04em] text-foreground">Checked recently</h2>
              </div>
              {recentItems.length > 0 ? (
                <button
                  type="button"
                  onClick={clearRecentRecommendations}
                  className="text-[11px] font-medium text-muted transition-colors hover:text-foreground"
                >
                  Clear history
                </button>
              ) : null}
            </div>

            {recentItems.length > 0 ? (
              <div className="mt-5 divide-y divide-border">
                {recentItems.map(({ recent, product }) => {
                  const brand = BRAND_MAP[product.brandId];
                  return (
                    <Link
                      key={recent.productId}
                      href={`/products/${product.slug}`}
                      className="group flex items-center gap-3.5 py-3.5 first:pt-0 last:pb-0"
                    >
                      <div className="w-12 shrink-0 sm:w-14">
                        <GarmentVisual
                          category={product.category}
                          colorHex={product.colorHex}
                          colorName={product.colorName}
                          fitType={product.fitType}
                          className="rounded-[14px]"
                          compact
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
                          {brand?.name ?? product.brandId} · {product.category}
                        </p>
                        <p className="mt-0.5 truncate text-sm font-semibold tracking-[-0.015em] text-foreground">{product.name}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted">
                          <span className="inline-flex items-center gap-1 text-foreground">
                            <Clock size={11} />
                            {formatShortDate(recent.createdAt)}
                          </span>
                          <span className="text-black/15">/</span>
                          <span>Alt {recent.alternativeSize ?? "none"}</span>
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">Size</p>
                        <p className="mt-0.5 text-[26px] font-black leading-none tracking-[-0.055em] text-foreground">{recent.recommendedSize}</p>
                        <p className="mt-1 text-[10px] font-medium tabular-nums text-accent">{recent.confidence}%</p>
                      </div>
                      <ArrowUpRight size={14} className="hidden shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:block" />
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-[20px] border border-dashed border-black/15 bg-background/60 px-6 py-10 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-muted">
                  <History size={18} />
                </span>
                <p className="mt-3 text-sm font-semibold text-foreground">No product checks yet.</p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">
                  Open any demo product to see its size breakdown. It will appear here automatically.
                </p>
                <Link href="/discover" className="btn-primary btn-sm mt-4">
                  Find a product
                  <ArrowUpRight size={13} />
                </Link>
              </div>
            )}

            <div className="mt-auto flex items-start gap-2 border-t border-border pt-4 text-[11px] leading-relaxed text-muted">
              <Info size={13} className="mt-0.5 shrink-0" />
              Recommendations update when your passport or Fit Memory changes. Sizes shown here are demo estimates unless labelled verified.
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <div id="fit-memory" className="scroll-mt-28 card p-5 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Fit Memory</p>
                <h2 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.04em] text-foreground">What your purchases taught us</h2>
              </div>
              <span className="chip text-[10px]">
                {fitMemory.length} {fitMemory.length === 1 ? "entry" : "entries"}
              </span>
            </div>
            <p className="mt-3 max-w-xl text-xs leading-relaxed text-muted">
              Feedback shifts the target ease for similar garments. It never changes your body measurements. Edit or delete any entry and future recommendations recalculate.
            </p>

            {fitMemory.length > 0 ? (
              <div className="mt-5 space-y-3">
                {fitMemory.map((entry) => {
                  const brand = BRAND_MAP[entry.brandId];
                  const product = PRODUCT_MAP[entry.productId];
                  const summary = feedbackSummary(entry);
                  const editing = editingId === entry.id;
                  return (
                    <div key={entry.id} className="rounded-[20px] border border-black/[0.07] bg-background p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <BrandMark monogram={brand?.monogram ?? entry.brandId.slice(0, 2).toUpperCase()} size="sm" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-semibold leading-snug tracking-[-0.015em] text-foreground">
                                {product ? (
                                  <Link href={`/products/${product.slug}`} className="transition-colors hover:text-accent">
                                    {entry.productName}
                                  </Link>
                                ) : (
                                  entry.productName
                                )}
                              </p>
                              {entry.isSample ? (
                                <span className="rounded-full border border-accent/15 bg-accent-soft px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-accent-strong">
                                  Sample record
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 text-[11px] leading-relaxed text-muted">
                              {brand?.name ?? entry.brandId} · {entry.category} · {titleCase(entry.fitType)} fit
                              {entry.purchasedSize ? ` · Bought size ${entry.purchasedSize}` : ""} · {formatShortDate(entry.updatedAt)}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingId(editing ? null : entry.id)}
                            aria-label={editing ? `Cancel editing feedback for ${entry.productName}` : `Edit feedback for ${entry.productName}`}
                            aria-expanded={editing}
                            className={cn(
                              "flex h-8 w-8 items-center justify-center rounded-full border transition-colors",
                              editing ? "border-accent bg-accent text-white" : "border-black/10 bg-white text-muted hover:text-foreground",
                            )}
                          >
                            {editing ? <X size={13} /> : <Pencil size={13} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFeedback(entry)}
                            aria-label={`Delete feedback for ${entry.productName}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-black/10 bg-white text-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {editing ? (
                        <FitMemoryEditor
                          entry={entry}
                          onCancel={() => setEditingId(null)}
                          onSave={(feedback) => {
                            updateFeedback(entry.id, feedback);
                            setEditingId(null);
                          }}
                        />
                      ) : (
                        <div className="mt-3 flex flex-wrap gap-1.5 pl-0 sm:pl-12">
                          {summary.map((item) => (
                            <span
                              key={item.label}
                              className={cn(
                                "rounded-full border px-2.5 py-1 text-[11px]",
                                item.negative
                                  ? "border-amber-500/20 bg-amber-50 text-amber-800"
                                  : "border-black/[0.07] bg-white text-muted",
                              )}
                            >
                              <span className="text-muted">{item.label}:</span>{" "}
                              <span className="font-medium text-foreground">{item.value}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 flex flex-col items-center justify-center rounded-[20px] border border-dashed border-black/15 bg-background/60 px-6 py-10 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-accent">
                  <Sparkles size={18} />
                </span>
                <p className="mt-3 text-sm font-semibold text-foreground">No fit feedback yet.</p>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-muted">
                  Bought a piece? Open its product page and tell FITVERSE how the chest, shoulders, length or waist felt. The next similar recommendation gets smarter.
                </p>
                <Link href="/discover" className="btn-primary btn-sm mt-4">
                  Find a product to log
                  <ArrowUpRight size={13} />
                </Link>
              </div>
            )}

            <p className="mt-4 flex items-start gap-2 border-t border-border pt-4 text-[11px] leading-relaxed text-muted">
              <Info size={13} className="mt-0.5 shrink-0" />
              Adjustments are weighted by category and fit similarity, then capped (chest ±6 cm, shoulder ±2.5 cm, length ±4 cm) so one review never takes over your profile.
            </p>
          </div>

          <div id="saved" className="scroll-mt-28 card flex flex-col p-5 sm:p-6 lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Saved products</p>
                <h2 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.04em] text-foreground">Pieces to revisit</h2>
              </div>
              <span className="chip text-[10px]">
                <Bookmark size={11} />
                {savedProducts.length}
              </span>
            </div>

            {savedWithRecommendations.length > 0 ? (
              <div className="mt-5 divide-y divide-border">
                {savedWithRecommendations.map(({ product, recommendation }) => {
                  const brand = BRAND_MAP[product.brandId];
                  return (
                    <div key={product.id} className="flex items-center gap-2 py-3.5 first:pt-0 last:pb-0">
                      <Link href={`/products/${product.slug}`} className="group flex min-w-0 flex-1 items-center gap-3">
                        <BrandMark monogram={brand?.monogram ?? "FV"} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold tracking-[-0.015em] text-foreground transition-colors group-hover:text-accent">
                            {product.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-muted">
                            {brand?.name ?? product.brandId} · {titleCase(product.fitType)} fit
                          </p>
                        </div>
                      </Link>
                      {recommendation.available ? (
                        <span className="shrink-0 rounded-full border border-black/[0.07] bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground">
                          Size {recommendation.recommendedSize}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => toggleSaved(product.id)}
                        aria-label={`Remove ${product.name} from saved products`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white text-muted transition-colors hover:border-black/25 hover:text-foreground"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-[20px] border border-dashed border-black/15 bg-background/60 px-6 py-10 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-muted">
                  <Bookmark size={18} />
                </span>
                <p className="mt-3 text-sm font-semibold text-foreground">Nothing saved yet.</p>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
                  Tap the bookmark on any product to keep it here with its current size recommendation.
                </p>
                <Link href="/discover" className="btn-primary btn-sm mt-4">
                  Browse demo products
                  <ArrowUpRight size={13} />
                </Link>
              </div>
            )}

            <div className="mt-auto flex items-start gap-2 border-t border-border pt-4 text-[11px] leading-relaxed text-muted">
              <Info size={13} className="mt-0.5 shrink-0" />
              Saved sizes reflect each product's current recommendation, including your latest Fit Memory.
            </div>
          </div>
        </div>

        <div id="compare" className="scroll-mt-28 mt-5">
          <BrandFitTable
            profile={profile}
            fitMemory={fitMemory}
            categories={["T-Shirts", "Shirts", "Jeans", "Trousers", "Hoodies"]}
            title={isSample ? "Sample profile · all five categories" : "Your profile · all five categories"}
          />
        </div>

        <div id="privacy-settings" className="scroll-mt-28 card mt-5 p-5 sm:p-6 lg:p-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Privacy &amp; data</p>
              <h2 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.04em] text-foreground">Your body data belongs to you.</h2>
            </div>
            <span className="chip w-fit text-[10px]">
              <ShieldCheck size={11} className="text-accent" />
              Local-first demo
            </span>
          </div>

          <div className="mt-5 grid gap-3 lg:grid-cols-3">
            <div className="rounded-[20px] border border-black/[0.07] bg-background p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-foreground">
                <LockKeyhole size={16} />
              </span>
              <h3 className="mt-4 text-[15px] font-semibold tracking-[-0.015em] text-foreground">Stays in this browser</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                In local demo mode, your Fit Passport, saved products and Fit Memory are kept in this browser&apos;s local storage. There is no account, no public profile, no analytics and no third-party tracking.
              </p>
            </div>

            <div className="flex flex-col rounded-[20px] border border-black/[0.07] bg-background p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-foreground">
                <Download size={16} />
              </span>
              <h3 className="mt-4 text-[15px] font-semibold tracking-[-0.015em] text-foreground">Export a copy</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Download a JSON file with this workspace&apos;s measurements, feedback, saved products and recent matches. The file contains sensitive data, so store it privately.
              </p>
              <button type="button" onClick={exportData} className="btn-secondary btn-sm mt-auto self-start">
                <Download size={13} />
                Export my data
              </button>
            </div>

            <div className="flex flex-col rounded-[20px] border border-red-200/70 bg-red-50/40 p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-red-600">
                <Trash2 size={16} />
              </span>
              <h3 className="mt-4 text-[15px] font-semibold tracking-[-0.015em] text-foreground">Delete everything</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Remove this browser&apos;s FITVERSE data completely. This includes the Fit Passport, saved products, Fit Memory entries and recent recommendations. It cannot be undone.
              </p>
              <button
                type="button"
                onClick={handleDeleteAll}
                className="btn btn-sm mt-auto self-start border border-red-200 bg-white text-red-700 hover:border-red-300 hover:bg-red-50"
              >
                <Trash2 size={13} />
                Delete all local data
              </button>
            </div>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-muted">
            FITVERSE never changes your body measurements from clothing feedback. Read the{" "}
            <Link href="/privacy" className="font-medium text-accent underline underline-offset-4">
              privacy notes
            </Link>{" "}
            for the full local-demo and AWS data path.
          </p>
        </div>
      </div>
    </section>
  );
}
