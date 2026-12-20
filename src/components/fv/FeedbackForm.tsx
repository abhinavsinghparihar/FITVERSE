"use client";

import { useState } from "react";
import { DIMENSION_LABELS } from "@/lib/universal/engine";
import { FEEDBACK_LABELS, type Dimension, type FeedbackMap, type FeedbackValue } from "@/lib/universal/types";
import { cn } from "@/lib/utils";

const OPTIONS: Record<Dimension, FeedbackValue[]> = {
  chest: ["too-tight", "perfect", "too-loose"],
  shoulder: ["too-tight", "perfect", "too-loose"],
  waist: ["too-tight", "perfect", "too-loose"],
  hip: ["too-tight", "perfect", "too-loose"],
  sleeve: ["too-short", "perfect", "too-long"],
  length: ["too-short", "perfect", "too-long"],
  inseam: ["too-short", "perfect", "too-long"],
};

export function FeedbackForm({
  dims,
  sizes,
  initial,
  initialSize,
  submitLabel = "Save feedback",
  onSubmit,
  onCancel,
}: {
  dims: Dimension[];
  sizes: string[];
  initial?: FeedbackMap;
  initialSize?: string;
  submitLabel?: string;
  onSubmit: (feedback: FeedbackMap, size?: string) => void;
  onCancel?: () => void;
}) {
  const [map, setMap] = useState<FeedbackMap>(initial ?? {});
  const [size, setSize] = useState(initialSize ?? "");
  const count = Object.keys(map).length;

  return (
    <div className="space-y-4">
      {sizes.length > 0 ? (
        <div>
          <label htmlFor="bought-size" className="label-xs">Size you bought</label>
          <select id="bought-size" className="select-base mt-2 max-w-[180px]" value={size} onChange={(e) => setSize(e.target.value)}>
            <option value="">Not sure</option>
            {sizes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      ) : null}
      {dims.map((dim) => (
        <fieldset key={dim}>
          <legend className="text-sm font-bold">{DIMENSION_LABELS[dim]}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {OPTIONS[dim].map((value) => {
              const on = map[dim] === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setMap((cur) => {
                      const next = { ...cur };
                      if (next[dim] === value) delete next[dim];
                      else next[dim] = value;
                      return next;
                    })
                  }
                  className={cn("rounded-full border px-3.5 py-1.5 text-sm", on ? "border-foreground bg-foreground text-background" : "border-border bg-white hover:border-foreground/30")}
                >
                  {FEEDBACK_LABELS[value]}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
      <p className="text-xs text-muted">Feedback only fine-tunes future recommendations. It never changes your body measurements.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={count === 0} onClick={() => onSubmit(map, size || undefined)} className="btn-primary btn-sm">{submitLabel}</button>
        {onCancel ? <button type="button" onClick={onCancel} className="btn-ghost btn-sm">Cancel</button> : null}
      </div>
    </div>
  );
}
