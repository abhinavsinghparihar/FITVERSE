import Link from "next/link";
import { AlertTriangle, BadgeCheck, FlaskConical, Info } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Compatibility, DimResult, UnivRecommendation, UnivUnavailable } from "@/lib/universal/engine";
import { formatDifference } from "@/lib/universal/engine";
import { formatLength } from "@/lib/universal/units";
import { CATEGORY_DEFS, type CategoryId, type UnitSystem, type VerificationStatus } from "@/lib/universal/types";

export function PageHeader({ eyebrow, title, accent, children }: { eyebrow: string; title: string; accent?: string; children?: ReactNode }) {
  return (
    <header className="border-b border-border pb-8 pt-28 sm:pt-32">
      <div className="section-shell">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display mt-4 text-balance text-[clamp(2.4rem,6vw,5rem)]">
          {title}
          {accent ? (
            <>
              <br />
              <span className="font-editorial font-normal text-accent">{accent}</span>
            </>
          ) : null}
        </h1>
        {children ? <div className="mt-5 max-w-2xl text-[16px] leading-relaxed text-muted">{children}</div> : null}
      </div>
    </header>
  );
}

export function StatusBadge({ status, compact }: { status: VerificationStatus; compact?: boolean }) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/25 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
        <BadgeCheck size={12} /> {compact ? "Verified" : "Verified data"}
      </span>
    );
  }
  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-600/30 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
        <AlertTriangle size={12} /> {compact ? "Pending" : "Pending verification"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-accent/25 bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent-strong">
      <FlaskConical size={12} /> {compact ? "Demo data" : "DEMO DATA · sample"}
    </span>
  );
}

export function DemoTag({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full bg-accent px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-white", className)}>
      Demo data
    </span>
  );
}

const COMPAT_STYLES: Record<Compatibility, string> = {
  High: "bg-emerald-50 text-emerald-800 border-emerald-600/25",
  Medium: "bg-amber-50 text-amber-800 border-amber-600/30",
  Low: "bg-rose-50 text-rose-800 border-rose-600/25",
};

export function CompatChip({ level, children }: { level: Compatibility; children?: ReactNode }) {
  return <span className={cn("inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", COMPAT_STYLES[level])}>{children ?? level}</span>;
}

export function ScoreMeter({ score }: { score: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-black/[0.07]" role="img" aria-label={`Compatibility ${score} out of 100`}>
      <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(2, Math.min(100, score))}%` }} />
    </div>
  );
}

/* ---------- Garment artwork (original line silhouettes, tinted by product colour) ---------- */

const SHAPES: Record<string, string> = {
  tee: "M30 14 L42 10 Q50 18 58 10 L70 14 L90 30 L80 42 L72 36 L72 88 L28 88 L28 36 L20 42 L10 30 Z",
  long: "M32 14 L42 9 Q50 20 58 9 L68 14 L92 58 L82 64 L70 40 L70 88 L30 88 L30 40 L18 64 L8 58 Z",
  pants: "M28 10 H72 L76 92 H54 L50 42 L46 92 H24 Z",
  shorts: "M26 18 H74 L80 62 H54 L50 40 L46 62 H20 Z",
  skirt: "M34 14 H66 L84 82 H16 Z",
  dress: "M38 10 L46 10 Q50 20 54 10 L62 10 L66 40 L58 46 L84 92 H16 L42 46 L34 40 Z",
  baby: "M36 14 L44 10 Q50 16 56 10 L64 14 L80 26 L72 36 L66 30 L68 56 L62 88 L52 88 L50 66 L48 88 L38 88 L32 56 L34 30 L28 36 L20 26 Z",
  shoe: "M8 62 Q12 46 28 46 L46 48 Q58 40 66 52 L88 58 Q95 62 93 72 H8 Z",
};

function shapeFor(category: CategoryId | "shoe"): string {
  if (category === "shoe") return "shoe";
  switch (category) {
    case "tshirts":
    case "tops":
      return "tee";
    case "shirts":
    case "hoodies":
    case "sweatshirts":
    case "jackets":
    case "school-uniforms":
      return "long";
    case "jeans":
    case "trousers":
    case "leggings":
    case "joggers":
      return "pants";
    case "shorts":
      return "shorts";
    case "skirts":
      return "skirt";
    case "dresses":
      return "dress";
    default:
      return "baby";
  }
}

function isDark(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b < 110;
}

export function GarmentSilhouette({ category, color, stroke, className }: { category: CategoryId | "shoe"; color: string; stroke?: string; className?: string }) {
  const key = shapeFor(category);
  const line = stroke ?? (isDark(color) ? "rgba(255,255,255,0.35)" : "rgba(10,10,10,0.3)");
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={`${category} illustration`}>
      <path d={SHAPES[key]} fill={color} stroke={line} strokeWidth="1.2" strokeLinejoin="round" />
      {key === "long" ? <path d="M50 20 V88" stroke={line} strokeWidth="0.8" fill="none" /> : null}
      {key === "shoe" ? <path d="M8 66 H93" stroke={line} strokeWidth="1.2" /> : null}
    </svg>
  );
}

export function GarmentArt({ category, color, className }: { category: CategoryId | "shoe"; color: string; className?: string }) {
  return (
    <div className={cn("flex items-center justify-center rounded-[20px] bg-[linear-gradient(160deg,#f6f4ef,#e6e2da)]", className)}>
      <GarmentSilhouette category={category} color={color} className="h-[78%] w-[78%] drop-shadow-[0_10px_14px_rgba(10,10,10,0.12)]" />
    </div>
  );
}

/* ---------- Dimension comparison ---------- */

export function DimensionTable({ dims, unit }: { dims: DimResult[]; unit: UnitSystem }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-[11px] uppercase tracking-[0.14em] text-muted">
            <th className="py-2 pr-3 font-semibold">Dimension</th>
            <th className="py-2 pr-3 font-semibold">Your body</th>
            <th className="py-2 pr-3 font-semibold">Your target</th>
            <th className="py-2 pr-3 font-semibold">Garment</th>
            <th className="py-2 font-semibold">Compatibility</th>
          </tr>
        </thead>
        <tbody>
          {dims.map((d) => (
            <tr key={d.dimension} className="border-b border-border/60 last:border-0">
              <td className="py-2.5 pr-3 font-medium">
                {d.label}
                {d.basis === "height-guide" ? <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">height guide</span> : null}
              </td>
              <td className="py-2.5 pr-3 text-muted">{d.bodyCm === null ? "—" : formatLength(d.bodyCm, unit)}</td>
              <td className="py-2.5 pr-3 text-muted">{formatLength(d.targetCm, unit)}</td>
              <td className="py-2.5 pr-3">
                {formatLength(d.garmentCm, unit)} <span className="text-xs text-muted">({formatDifference(d.differenceCm)})</span>
              </td>
              <td className="py-2.5">
                <CompatChip level={d.compatibility} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SizeResultCard({ result, unit, title = "Your recommended size" }: { result: UnivRecommendation | UnivUnavailable; unit: UnitSystem; title?: string }) {
  if (!result.available) {
    return (
      <div className="card p-6">
        <p className="label-xs">{title}</p>
        <p className="mt-3 flex items-start gap-2 text-lg font-bold leading-snug">
          <Info size={20} className="mt-0.5 shrink-0 text-accent" />
          {result.reason}
        </p>
        {result.needs.length > 0 ? (
          <p className="mt-3 text-sm text-muted">
            Add your <strong>{result.needs.join(", ").toLowerCase()}</strong> to your Fit Passport to get a size.
          </p>
        ) : null}
        <div className="mt-4">
          <StatusBadge status={result.verification.status} />
        </div>
      </div>
    );
  }
  return (
    <div className="card p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-xs">{title}</p>
          <p className="mt-2 text-[clamp(3rem,8vw,4.5rem)] font-black leading-none tracking-[-0.06em]">{result.recommendedSize}</p>
          {result.alternativeSize ? <p className="mt-2 text-sm text-muted">Alternative: <strong className="text-foreground">{result.alternativeSize}</strong></p> : null}
        </div>
        <div className="min-w-[180px] flex-1 sm:max-w-[260px]">
          <p className="text-sm font-semibold">Fit compatibility: {result.fitScore}/100</p>
          <div className="mt-2">
            <ScoreMeter score={result.fitScore} />
          </div>
          <p className="mt-2 text-xs text-muted">A measurement-based similarity score, not a probability of fit.</p>
        </div>
      </div>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {result.dimensions.map((d) => (
          <li key={d.dimension} className="flex items-center justify-between rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm">
            <span>{d.label} compatibility</span>
            <CompatChip level={d.compatibility} />
          </li>
        ))}
      </ul>
      <p className="mt-5 text-[15px] leading-relaxed">{result.explanation}</p>
      {result.sizeNote ? <p className="mt-2 text-sm text-muted">{result.sizeNote}</p> : null}
      {result.crossSegmentNote ? <p className="mt-2 text-sm text-muted">{result.crossSegmentNote}</p> : null}
      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-4 text-xs text-muted">
        <StatusBadge status={result.verification.status} />
        <span>Source: {result.verification.source}</span>
        <span>{result.verification.lastVerifiedAt ? `Verified ${result.verification.lastVerifiedAt}` : `Never verified · reviewed ${result.verification.lastCheckedAt}`}</span>
      </div>
    </div>
  );
}

export function EmptyPassport({ text = "Create your Fit Passport to see sizes made for you." }: { text?: string }) {
  return (
    <div className="card p-8 text-center">
      <p className="text-xl font-bold tracking-[-0.03em]">{text}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">It takes about a minute. You only need to do it once, and you can skip any optional measurement.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Link href="/passport" className="btn-primary">Find My Size</Link>
        <Link href="/demo" className="btn-secondary">Try the demo</Link>
      </div>
    </div>
  );
}

export function categoryName(category: CategoryId): string {
  return CATEGORY_DEFS[category].label;
}
