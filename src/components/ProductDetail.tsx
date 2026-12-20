"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronRight,
  CircleAlert,
  Info,
  MessageSquarePlus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { useFitverse } from "@/components/providers/FitverseProvider";
import { BrandMark } from "@/components/ui/BrandMark";
import { ProductImage } from "@/components/ui/ProductImage";
import { DIMENSION_LABELS, comparisonStatusLabel, recommendSize } from "@/lib/engine";
import {
  BOTTOM_DIMENSIONS,
  TOP_DIMENSIONS,
  isTopCategory,
  type Brand,
  type Dimension,
  type FitFeedbackValues,
  type LengthFeel,
  type Product,
  type SizeEvaluation,
  type SizeRecommendation,
  type Tightness,
} from "@/lib/types";
import { cn, formatPrice, titleCase } from "@/lib/utils";
import { RealShopPanel } from "@/components/ui/RealShop";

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

interface FeedbackDraft {
  chest?: Tightness;
  shoulders?: Tightness;
  length?: LengthFeel;
  waist?: Tightness;
}

function barTone(status: "tight" | "close" | "roomy"): string {
  if (status === "tight") return "bg-amber-500";
  if (status === "roomy") return "bg-foreground/70";
  return "bg-accent";
}

function FeedbackRow({
  label,
  hint,
  options,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  options: Array<{ value: string; label: string }>;
  value: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="text-xs font-semibold tracking-[-0.01em] text-foreground">
        {label}
        {hint ? <span className="ml-1.5 font-normal text-muted">{hint}</span> : null}
      </legend>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={cn(
                "rounded-full border px-2 py-2.5 text-xs font-medium transition-all duration-300",
                selected
                  ? "border-accent bg-accent text-white shadow-[0_10px_25px_-14px_rgba(76,61,245,0.9)]"
                  : "border-black/10 bg-white text-muted hover:border-black/25 hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function EvaluationBars({ evaluation }: { evaluation: SizeEvaluation }) {
  return (
    <div className="space-y-4">
      {evaluation.comparisons.map((comparison) => (
        <div key={comparison.dimension}>
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-medium text-foreground">
              {comparison.label}
              <span className="ml-2 text-[10px] font-normal text-muted">{comparisonStatusLabel(comparison)}</span>
            </span>
            <span className="font-semibold tabular-nums text-foreground">{comparison.matchPercent}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
            <div
              className={cn("h-full rounded-full transition-all duration-500", barTone(comparison.status))}
              style={{ width: `${comparison.matchPercent}%` }}
            />
          </div>
          <div className="mt-1.5 flex flex-wrap justify-between gap-x-3 gap-y-0.5 text-[10px] tabular-nums text-muted">
            <span>Garment {comparison.garmentCm} cm</span>
            <span>
              Target {comparison.targetCm} cm · {comparison.differenceCm > 0 ? "+" : ""}
              {comparison.differenceCm} cm
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProductDetail({ product, brand, related }: { product: Product; brand: Brand; related: Product[] }) {
  const {
    hydrated,
    activeProfile,
    isDemo,
    workspace,
    isSaved,
    toggleSaved,
    addFeedback,
    recordRecommendation,
    enterDemo,
  } = useFitverse();

  const isTop = isTopCategory(product.category);
  const dimensions: readonly Dimension[] = isTop ? TOP_DIMENSIONS : BOTTOM_DIMENSIONS;

  const rec = useMemo(
    () => (activeProfile ? recommendSize(activeProfile, product, workspace.fitMemory) : null),
    [activeProfile, workspace.fitMemory, product],
  );
  const availableRec: SizeRecommendation | null = rec && rec.available ? rec : null;
  const unavailableRec = rec && !rec.available ? rec : null;

  const [inspectedSize, setInspectedSize] = useState<string | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackDraft, setFeedbackDraft] = useState<FeedbackDraft>({});
  const [purchasedSize, setPurchasedSize] = useState("");
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSaved, setFeedbackSaved] = useState(false);

  useEffect(() => {
    if (availableRec) setInspectedSize(availableRec.recommendedSize);
  }, [availableRec?.recommendedSize, availableRec]);

  const fitSignature = workspace.fitMemory.map((entry) => `${entry.id}:${entry.updatedAt}`).join("|");
  const recommendedSize = availableRec?.recommendedSize;
  const alternativeSize = availableRec?.alternativeSize ?? null;
  const recommendedConfidence = availableRec?.confidence;

  useEffect(() => {
    if (!hydrated || !recommendedSize || recommendedConfidence === undefined) return;
    recordRecommendation({
      productId: product.id,
      recommendedSize,
      alternativeSize,
      confidence: recommendedConfidence,
    });
  }, [
    hydrated,
    product.id,
    recommendedSize,
    alternativeSize,
    recommendedConfidence,
    fitSignature,
    recordRecommendation,
  ]);

  const activeSize = availableRec
    ? inspectedSize && availableRec.evaluations.some((item) => item.size === inspectedSize)
      ? inspectedSize
      : availableRec.recommendedSize
    : null;
  const inspectedEvaluation =
    availableRec && activeSize
      ? availableRec.evaluations.find((item) => item.size === activeSize) ?? null
      : null;
  const isInspectingRecommended = Boolean(availableRec && activeSize === availableRec.recommendedSize);
  const saved = hydrated && isSaved(product.id);

  const chartSizes = product.availableSizes.filter((size) => product.sizeChart[size]);
  const feedbackRows: Array<{
    key: keyof FeedbackDraft;
    label: string;
    hint?: string;
    options: Array<{ value: string; label: string }>;
  }> = isTop
    ? [
        { key: "chest", label: "Chest", options: TIGHTNESS_OPTIONS },
        { key: "shoulders", label: "Shoulders", options: TIGHTNESS_OPTIONS },
        { key: "length", label: "Length", options: LENGTH_OPTIONS },
      ]
    : [
        { key: "waist", label: "Waist", options: TIGHTNESS_OPTIONS },
        { key: "length", label: "Length (inseam)", hint: "leg length", options: LENGTH_OPTIONS },
      ];

  const openFeedbackForm = () => {
    if (feedbackOpen) {
      setFeedbackOpen(false);
      return;
    }
    setPurchasedSize(activeSize ?? availableRec?.recommendedSize ?? chartSizes[0] ?? "");
    setFeedbackDraft({});
    setFeedbackError(null);
    setFeedbackSaved(false);
    setFeedbackOpen(true);
  };

  const handleFeedbackSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!purchasedSize) {
      setFeedbackError("Choose the size you bought.");
      return;
    }
    const missing = feedbackRows.filter((row) => !feedbackDraft[row.key]);
    if (missing.length > 0) {
      setFeedbackError("Answer each fit question so Fit Memory can learn from it.");
      return;
    }
    const feedback: FitFeedbackValues = isTop
      ? { chest: feedbackDraft.chest, shoulders: feedbackDraft.shoulders, length: feedbackDraft.length }
      : { waist: feedbackDraft.waist, length: feedbackDraft.length };
    addFeedback({ productId: product.id, purchasedSize, feedback });
    setFeedbackOpen(false);
    setFeedbackDraft({});
    setFeedbackError(null);
    setFeedbackSaved(true);
  };

  const specItems = [
    { label: "Fit type", value: `${titleCase(product.fitType)} fit` },
    { label: "Fabric", value: product.material },
    ...(isTop
      ? [
          { label: "Shoulder detail", value: product.shoulderFit ?? "Regular" },
          { label: "Length detail", value: product.lengthFit },
        ]
      : [
          { label: "Length detail", value: product.lengthFit },
          { label: "Garment data", value: "Demo chart" },
        ]),
  ];

  return (
    <section className="relative isolate overflow-hidden pb-20 pt-28 sm:pt-32 lg:pb-28 lg:pt-32">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="soft-grid absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_52%)]" />
        <div className="absolute -right-36 top-0 h-[440px] w-[440px] rounded-full bg-accent-soft/65 blur-[130px]" />
      </div>

      <div className="section-shell">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
          <Link href="/discover" className="transition-colors hover:text-foreground">
            Reverse Fit Finder
          </Link>
          <ChevronRight size={12} />
          <Link href="/discover" className="transition-colors hover:text-foreground">
            {brand.name}
          </Link>
          <ChevronRight size={12} />
          <span className="text-foreground">{product.name}</span>
        </nav>

        <div className="mt-7 grid gap-7 lg:grid-cols-12 lg:items-start lg:gap-9">
          <div className="min-w-0 lg:col-span-7">
            <div className="card overflow-hidden p-2.5 sm:p-3">
              <div className="relative">
                <ProductImage
                  product={product}
                  className="aspect-[4/4.15] rounded-[22px] sm:aspect-[4/3.7]"
                  photoClassName="aspect-[4/4.15] rounded-[22px] sm:aspect-[4/3.7]"
                />
                <div className="absolute left-5 top-5 flex flex-wrap gap-1.5">
                  <span className="rounded-full border border-black/10 bg-white/85 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-foreground/70 backdrop-blur">
                    Demo data
                  </span>
                  <span className="rounded-full border border-black/10 bg-white/85 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-foreground/70 backdrop-blur">
                    {product.category}
                  </span>
                </div>
                <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full border border-black/10 bg-white/85 px-3 py-1.5 text-[11px] font-medium text-foreground backdrop-blur">
                  <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: product.colorHex }} />
                  {product.colorName}
                </div>
              </div>
            </div>

            <div className="card-flat mt-4 bg-white/70 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="label-xs">Demo garment measurements</p>
                  <p className="mt-1 text-sm font-semibold tracking-[-0.01em] text-foreground">Flat garment chart · centimetres</p>
                </div>
                <span className="flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  Sample · not official
                </span>
              </div>
              <p className="mt-3 max-w-xl text-xs leading-relaxed text-muted">
                These are garment measurements, not body measurements. The engine compares them with your body plus your preferred ease. Chest, waist and hip are garment circumferences; shoulder and length are flat dimensions.
              </p>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[360px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-border">
                      <th scope="col" className="pb-2.5 pr-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                        Size
                      </th>
                      {dimensions.map((dimension) => (
                        <th
                          key={dimension}
                          scope="col"
                          className="pb-2.5 pr-4 text-right text-[10px] font-semibold uppercase tracking-[0.14em] text-muted last:pr-0"
                        >
                          {DIMENSION_LABELS[dimension]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {chartSizes.map((size) => (
                      <tr key={size} className="border-b border-border last:border-b-0">
                        <th scope="row" className="py-3 pr-4 text-sm font-semibold text-foreground">
                          {size}
                          {availableRec && size === availableRec.recommendedSize ? (
                            <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-accent-strong">
                              Your size
                            </span>
                          ) : null}
                        </th>
                        {dimensions.map((dimension) => (
                          <td key={dimension} className="py-3 pr-4 text-right tabular-nums text-foreground/80 last:pr-0">
                            {typeof product.sizeChart[size][dimension] === "number"
                              ? `${product.sizeChart[size][dimension]} cm`
                              : "—"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="mt-4 text-[11px] leading-relaxed text-muted">
                Source: {product.measurementSource} · Checked {product.lastCheckedAt} · Data status: {product.verificationStatus}.
              </p>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                  <BrandMark monogram={brand.monogram} size="xs" />
                  {brand.name} · {product.category}
                </span>
                <h1 className="mt-4 text-balance text-[clamp(2.1rem,3.9vw,3.15rem)] font-black leading-[0.98] tracking-[-0.048em] text-foreground">
                  {product.name}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => toggleSaved(product.id)}
                disabled={!hydrated}
                aria-pressed={saved}
                aria-label={saved ? "Remove from saved products" : "Save this product"}
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all duration-300",
                  saved
                    ? "border-accent bg-accent text-white shadow-[0_14px_30px_-16px_rgba(76,61,245,0.9)]"
                    : "border-black/10 bg-white text-foreground hover:border-black/30",
                )}
              >
                {saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
              <span className="text-[22px] font-semibold tracking-[-0.03em] text-foreground">{formatPrice(product.price, product.currency)}</span>
              <span className="text-black/20">/</span>
              <span className="font-medium text-foreground">{titleCase(product.fitType)} fit</span>
              <span className="text-black/20">/</span>
              <span className="text-muted">{product.colorName}</span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted">{product.description}</p>

            <RealShopPanel brandId={product.brandId} category={product.category} />

            <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[18px] border border-border bg-border text-xs">
              {specItems.map((item) => (
                <div key={item.label} className="bg-white px-3.5 py-3">
                  <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">{item.label}</dt>
                  <dd className="mt-1 font-medium leading-snug text-foreground">{item.value}</dd>
                </div>
              ))}
            </dl>

            <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-muted">
              <Info size={13} className="mt-0.5 shrink-0" />
              Sample product listing and sample measurements. FITVERSE is not affiliated with {brand.name}.
            </p>

            <div className="card mt-5 p-5 sm:p-6">
              {!hydrated ? (
                <div className="space-y-3">
                  <div className="h-3 w-24 animate-pulse rounded-full bg-secondary" />
                  <div className="h-16 w-40 animate-pulse rounded-2xl bg-secondary" />
                  <div className="h-20 w-full animate-pulse rounded-2xl bg-secondary" />
                </div>
              ) : !activeProfile ? (
                <div className="py-2 text-center">
                  <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
                    <Sparkles size={18} />
                  </span>
                  <h2 className="mt-4 text-[24px] font-bold leading-tight tracking-[-0.035em] text-foreground">
                    Get your size for this piece.
                  </h2>
                  <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
                    Use your Fit Passport for a measurement-based recommendation, or switch on the sample profile to try it right now. No account needed.
                  </p>
                  <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
                    <Link href="/passport" className="btn-primary btn-sm">
                      Create my Fit Passport
                      <ArrowUpRight size={14} />
                    </Link>
                    <button type="button" onClick={enterDemo} className="btn-secondary btn-sm">
                      Use sample profile
                    </button>
                  </div>
                </div>
              ) : unavailableRec ? (
                <div>
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                      <CircleAlert size={17} />
                    </span>
                    <div>
                      <p className="label-xs">Estimate unavailable</p>
                      <h2 className="mt-1 text-[20px] font-bold leading-tight tracking-[-0.03em] text-foreground">
                        FITVERSE will not guess this size.
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted">{unavailableRec.reason}</p>
                    </div>
                  </div>
                  <Link href="/passport" className="btn-secondary btn-sm mt-5">
                    Update my Fit Passport
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
              ) : availableRec && inspectedEvaluation && activeSize ? (
                <div>
                  {feedbackSaved ? (
                    <div className="mb-4 flex items-start gap-2.5 rounded-[18px] border border-emerald-600/15 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-900">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                        <Check size={12} strokeWidth={2.6} />
                      </span>
                      <p>
                        <span className="font-semibold">Fit Memory saved{isDemo ? " as a sample entry" : ""}.</span> Your recommendation has been recalculated.{" "}
                        <Link href="/dashboard#fit-memory" className="font-semibold underline underline-offset-4">
                          View Fit Memory
                        </Link>
                        .
                      </p>
                    </div>
                  ) : null}

                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="label-xs">
                        {isInspectingRecommended ? "Your recommended size" : "Inspecting size"}
                      </p>
                      <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-2">
                        <span className="text-[72px] font-black leading-[0.78] tracking-[-0.075em] text-foreground">
                          {activeSize}
                        </span>
                        {isInspectingRecommended ? (
                          <span className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent-strong">
                            <Sparkles size={11} />
                            Best match
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setInspectedSize(availableRec.recommendedSize)}
                            className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-2.5 py-1 text-[10px] font-semibold text-muted transition hover:text-foreground"
                          >
                            <RotateCcw size={11} />
                            Back to {availableRec.recommendedSize}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="label-xs">Fit confidence</p>
                      <p className="mt-1 text-[34px] font-bold leading-none tracking-[-0.055em] text-foreground">
                        {inspectedEvaluation.confidence}%
                      </p>
                      <p className="mt-1.5 text-[10px] text-muted">
                        {inspectedEvaluation.confidence >= 85 ? "High" : inspectedEvaluation.confidence >= 70 ? "Medium" : "Low"} · size {activeSize}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="label-xs">Inspect another size</p>
                      <p className="text-[10px] text-muted">Dot marks our recommendation</p>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {availableRec.evaluations.map((evaluation) => {
                        const active = evaluation.size === activeSize;
                        const recommended = evaluation.size === availableRec.recommendedSize;
                        return (
                          <button
                            key={evaluation.size}
                            type="button"
                            onClick={() => setInspectedSize(evaluation.size)}
                            aria-pressed={active}
                            aria-label={`Size ${evaluation.size}${recommended ? ", recommended" : ""}`}
                            className={cn(
                              "relative h-11 min-w-11 rounded-full border px-4 text-sm font-semibold transition-all duration-300",
                              active
                                ? "border-foreground bg-foreground text-background"
                                : "border-black/10 bg-white text-foreground hover:border-black/30",
                            )}
                          >
                            {evaluation.size}
                            {recommended ? (
                              <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-accent" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {!isInspectingRecommended ? (
                    <p className="mt-4 rounded-[16px] border border-border bg-white px-3.5 py-3 text-xs leading-relaxed text-muted">
                      {availableRec.sizeNote ?? `Size ${availableRec.recommendedSize} is still your closest match. You are inspecting ${activeSize}.`}
                    </p>
                  ) : null}

                  <div className="mt-5 rounded-[20px] border border-border bg-background p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <p className="label-xs">Measurement match for size {activeSize}</p>
                      <span className="text-[10px] font-medium text-muted">{availableRec.dataCoverage}% data coverage</span>
                    </div>
                    <div className="mt-4">
                      <EvaluationBars evaluation={inspectedEvaluation} />
                    </div>
                  </div>

                  <p className="mt-4 rounded-[18px] border border-black/[0.06] bg-white px-4 py-3.5 text-xs leading-relaxed text-muted">
                    <span className="font-semibold text-foreground">Why {availableRec.recommendedSize}: </span>
                    {availableRec.explanation}
                  </p>

                  {availableRec.sizeNote && isInspectingRecommended ? (
                    <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted">
                      <Info size={14} className="mt-0.5 shrink-0" />
                      {availableRec.sizeNote}
                    </p>
                  ) : null}

                  {availableRec.memory.applied ? (
                    <div className="mt-4 rounded-[18px] border border-accent/15 bg-accent-soft/55 p-4">
                      <p className="flex items-center gap-2 text-xs font-semibold text-accent-strong">
                        <Sparkles size={14} />
                        Fit Memory adjusted this recommendation
                      </p>
                      <ul className="mt-2 space-y-1.5">
                        {availableRec.memory.reasons.map((reason) => (
                          <li key={reason} className="text-xs leading-relaxed text-accent-strong/80">
                            {reason}
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-[11px] leading-relaxed text-accent-strong/70">
                        Your body measurements were not changed.
                      </p>
                    </div>
                  ) : null}

                  {availableRec.missingMeasurements.length > 0 ? (
                    <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                      <Info size={13} className="mt-0.5 shrink-0" />
                      <span>
                        Missing from your passport: {availableRec.missingMeasurements.join(", ")}. This lowers confidence but does not stop the estimate.{" "}
                        <Link href="/passport" className="font-medium text-accent underline underline-offset-4">
                          Add them
                        </Link>
                        .
                      </span>
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]",
                        availableRec.isEstimate
                          ? "border-amber-500/20 bg-amber-50 text-amber-800"
                          : "border-emerald-600/20 bg-emerald-50 text-emerald-800",
                      )}
                    >
                      <span className={cn("h-1.5 w-1.5 rounded-full", availableRec.isEstimate ? "bg-amber-500" : "bg-emerald-600")} />
                      {availableRec.isEstimate ? "Demo estimate" : "Verified chart"}
                    </span>
                    <span className="text-[11px] text-muted">{availableRec.dataLabel}</span>
                  </div>

                  <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => toggleSaved(product.id)}
                      disabled={!hydrated}
                      className={cn(
                        "btn-secondary flex-1 px-4 text-xs",
                        saved && "border-accent/40 bg-accent-soft text-accent-strong hover:bg-accent-soft",
                      )}
                    >
                      {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                      {saved ? "Saved to your list" : "Save to favourites"}
                    </button>
                    <button
                      type="button"
                      onClick={openFeedbackForm}
                      aria-expanded={feedbackOpen}
                      className="btn-primary flex-1 px-4 text-xs"
                    >
                      {feedbackOpen ? <X size={15} /> : <MessageSquarePlus size={15} />}
                      {feedbackOpen ? "Close feedback form" : isDemo ? "Add sample fit feedback" : "I own this — add fit feedback"}
                    </button>
                  </div>

                  {feedbackOpen ? (
                    <div className="animate-fade-up mt-4 rounded-[20px] border border-black/[0.08] bg-background p-4 sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold tracking-[-0.01em] text-foreground">How did the fit feel?</p>
                          <p className="mt-1 text-xs leading-relaxed text-muted">
                            This updates fit targets for similar garments. It never changes your body measurements.
                          </p>
                        </div>
                        <span className="chip-accent shrink-0 px-2.5 py-1 text-[10px]">Fit Memory</span>
                      </div>

                      <form onSubmit={handleFeedbackSubmit} className="mt-5 space-y-5">
                        <label className="block">
                          <span className="label-xs">Size you bought</span>
                          <select
                            value={purchasedSize}
                            onChange={(event) => setPurchasedSize(event.target.value)}
                            className="select-base mt-2"
                          >
                            {availableRec.evaluations.map((evaluation) => (
                              <option key={evaluation.size} value={evaluation.size}>
                                Size {evaluation.size}
                                {evaluation.size === availableRec.recommendedSize ? " (our recommendation)" : ""}
                              </option>
                            ))}
                          </select>
                        </label>

                        {feedbackRows.map((row) => (
                          <FeedbackRow
                            key={row.key}
                            label={row.label}
                            hint={row.hint}
                            options={row.options}
                            value={feedbackDraft[row.key]}
                            onChange={(value) => {
                              setFeedbackDraft((current) => ({ ...current, [row.key]: value }));
                              setFeedbackError(null);
                            }}
                          />
                        ))}

                        {feedbackError ? (
                          <p role="alert" className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                            <CircleAlert size={13} />
                            {feedbackError}
                          </p>
                        ) : null}

                        <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-[10px] leading-relaxed text-muted">
                            {isDemo ? "Saved as a sample record in the demo workspace." : "Stored privately in this browser."}
                          </p>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => setFeedbackOpen(false)} className="btn-secondary btn-sm">
                              Cancel
                            </button>
                            <button type="submit" className="btn-primary btn-sm">
                              Save to Fit Memory
                              <Check size={14} />
                            </button>
                          </div>
                        </div>
                      </form>
                    </div>
                  ) : null}

                  {isDemo ? (
                    <p className="mt-4 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-muted">
                      <ShieldCheck size={12} className="text-accent" />
                      Sample profile · sample workspace
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {related.length > 0 ? (
          <div className="mt-16 border-t border-border pt-10 sm:mt-20">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Keep comparing</p>
                <h2 className="mt-3 text-[clamp(1.9rem,3.5vw,2.8rem)] font-black leading-[0.98] tracking-[-0.045em] text-foreground">
                  More fits to <span className="font-editorial font-normal text-accent">explore.</span>
                </h2>
              </div>
              <Link href="/discover" className="link-underline self-start text-sm sm:self-auto">
                Open Reverse Fit Finder
                <ArrowUpRight size={13} />
              </Link>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
