"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useFamily } from "./FamilyProvider";
import { DemoTag } from "./ui";
import { RELATION_LABELS, SEGMENT_LABELS } from "@/lib/universal/types";
import { cn } from "@/lib/utils";

/** Compact switcher used across pages so every screen answers "for whom?". */
export function MemberSwitcher({ className }: { className?: string }) {
  const { members, active, setActive, isDemo } = useFamily();
  if (members.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)} role="group" aria-label="Choose family profile">
      {members.map((m) => {
        const on = active?.id === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => setActive(m.id)}
            aria-pressed={on}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
              on ? "border-foreground bg-foreground text-background" : "border-border bg-white hover:border-foreground/30",
            )}
          >
            <span>{m.name}</span>
            <span className={cn("text-[10px] uppercase tracking-wider", on ? "text-white/70" : "text-muted")}>
              {SEGMENT_LABELS[m.segment]}
              {m.relation !== "self" ? ` · ${RELATION_LABELS[m.relation]}` : ""}
            </span>
          </button>
        );
      })}
      {!isDemo ? (
        <Link href="/passport" className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-foreground/30 px-4 py-2 text-sm font-medium hover:bg-white">
          <Plus size={14} /> Add profile
        </Link>
      ) : (
        <DemoTag />
      )}
    </div>
  );
}
