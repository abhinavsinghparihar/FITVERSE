import { cn } from "@/lib/utils";

export type MeasurementGlyphKind =
  | "heightCm"
  | "weightKg"
  | "chestCm"
  | "shoulderCm"
  | "waistCm"
  | "hipCm"
  | "inseamCm";

interface MeasurementGlyphProps {
  kind: MeasurementGlyphKind;
  className?: string;
}

/**
 * Small in-house line illustrations for the measurement form. Each glyph
 * highlights the body line being measured in the FITVERSE accent colour.
 */
export function MeasurementGlyph({ kind, className }: MeasurementGlyphProps) {
  const base = "rgba(10,10,10,0.28)";
  const accent = "#4c3df5";

  if (kind === "weightKg") {
    return (
      <span
        aria-hidden="true"
        className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-black/[0.07] bg-background", className)}
      >
        <svg viewBox="0 0 64 64" className="h-9 w-9" fill="none">
          <rect x="11" y="17" width="42" height="35" rx="10" stroke={base} strokeWidth="2" />
          <path d="M22 24 Q32 17 42 24" stroke={base} strokeWidth="2" strokeLinecap="round" />
          <path d="M32 42 L32 29" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M32 29 L39 33" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="32" cy="42" r="2.6" fill={accent} />
        </svg>
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-black/[0.07] bg-background", className)}
    >
      <svg viewBox="0 0 64 64" className="h-9 w-9" fill="none">
        <circle cx="31" cy="9" r="5" stroke={base} strokeWidth="2" />
        <path
          d="M22 19 Q31 16 40 19 L45 26 L42 31 L40 27 L40 37 Q39 47 35 54 L34 59 M28 59 L27 54 Q23 47 22 37 L22 27 L20 31 L17 26 L21 19"
          stroke={base}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {kind === "heightCm" && (
          <>
            <path d="M54 9 V59" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M50.5 12.5 L54 9 L57.5 12.5 M50.5 55.5 L54 59 L57.5 55.5" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {kind === "shoulderCm" && (
          <>
            <path d="M17 21 H45" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M20 18.5 L17 21 L20 23.5 M42 18.5 L45 21 L42 23.5" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {kind === "chestCm" && (
          <>
            <path d="M19 29 Q31 32 43 29" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M31 24 V34 M28.5 26.5 L31 24 L33.5 26.5 M28.5 31.5 L31 34 L33.5 31.5" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {kind === "waistCm" && (
          <>
            <path d="M21 41 Q31 43 41 41" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M21 38.5 V43.5 M41 38.5 V43.5" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {kind === "hipCm" && (
          <>
            <path d="M20 49 Q31 52 42 49" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M20 46.5 V51.5 M42 46.5 V51.5" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {kind === "inseamCm" && (
          <>
            <path d="M36 43 L34 58" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M39 45 L37 43 L33 44.5 M37 56 L34 58 L31.5 55.5" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
      </svg>
    </span>
  );
}
