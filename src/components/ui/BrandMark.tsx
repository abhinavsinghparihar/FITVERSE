import { cn } from "@/lib/utils";

interface BrandMarkProps {
  monogram: string;
  size?: "xs" | "sm" | "md" | "lg";
  tone?: "light" | "dark" | "accent";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandMarkProps["size"]>, string> = {
  xs: "h-7 w-7 text-[9px]",
  sm: "h-9 w-9 text-[10px]",
  md: "h-11 w-11 text-[11px]",
  lg: "h-14 w-14 text-xs",
};

const TONE_CLASSES: Record<NonNullable<BrandMarkProps["tone"]>, string> = {
  light: "border border-black/10 bg-secondary text-foreground",
  dark: "border border-white/10 bg-white/10 text-white",
  accent: "border border-accent/15 bg-accent-soft text-accent-strong",
};

export function BrandMark({ monogram, size = "md", tone = "light", className }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold uppercase tracking-[0.04em]",
        SIZE_CLASSES[size],
        TONE_CLASSES[tone],
        className,
      )}
    >
      {monogram}
    </span>
  );
}
