"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { MAX_MEMBERS } from "@/lib/universal/store";
import { completeness } from "@/lib/universal/measurements";
import { AGE_GROUP_LABELS, RELATION_LABELS, SEGMENT_LABELS, type Member } from "@/lib/universal/types";
import { cn } from "@/lib/utils";
import { useFamily } from "./FamilyProvider";
import { DemoTag } from "./ui";

export function FamilyGrid({ showActions = true }: { showActions?: boolean }) {
  const { members, active, setActive, deleteMember, exportData, isDemo, state } = useFamily();
  const [confirm, setConfirm] = useState<Member | null>(null);

  return (
    <div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => {
          const on = active?.id === m.id;
          const done = completeness(m);
          const data = state.data[m.id];
          return (
            <li key={m.id} className={cn("card flex flex-col p-5", on && "ring-4 ring-accent/15")}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xl font-black tracking-[-0.03em]">{m.name}</p>
                  <p className="text-sm text-muted">{RELATION_LABELS[m.relation]} · {SEGMENT_LABELS[m.segment]}{m.ageGroup ? ` · ${AGE_GROUP_LABELS[m.ageGroup]}` : ""}</p>
                </div>
                {m.isDemo ? <DemoTag /> : on ? <span className="chip-accent">Active</span> : null}
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-xs text-muted"><span>Passport completeness</span><span>{done}%</span></div>
                <div className="mt-1.5 h-1.5 rounded-full bg-black/10"><div className="h-full rounded-full bg-accent" style={{ width: `${done}%` }} /></div>
              </div>
              <p className="mt-3 text-xs text-muted">{data ? `${data.saved.length} saved · ${data.feedback.length} fit notes${m.segment === "kids" ? ` · ${data.growth.length} growth records` : ""}` : ""}</p>
              <p className="mt-2 text-[11px] text-muted">Private to this profile. Measurements never change automatically.</p>
              <div className="mt-4 flex flex-wrap gap-2 pt-1">
                {!on ? <button type="button" className="btn-primary btn-sm" onClick={() => setActive(m.id)}>Use this profile</button> : null}
                {showActions ? (
                  <>
                    {!isDemo ? <Link href={`/passport?member=${m.id}`} className="btn-secondary btn-sm"><Pencil size={13} /> Edit</Link> : null}
                    <button type="button" className="btn-secondary btn-sm" onClick={() => exportData(m.id)}><Download size={13} /> Export</button>
                    {!isDemo ? <button type="button" className="btn-ghost btn-sm text-rose-700" onClick={() => setConfirm(m)} aria-label={`Delete ${m.name}`}><Trash2 size={13} /> Delete</button> : null}
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
        {!isDemo && members.length < MAX_MEMBERS ? (
          <li>
            <Link href="/passport" className="card-flat flex h-full min-h-[200px] flex-col items-center justify-center gap-2 border-dashed p-5 text-center hover:bg-white">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary"><Plus size={18} /></span>
              <span className="font-bold">Add a family profile</span>
              <span className="text-xs text-muted">Child, partner, parent or friend</span>
            </Link>
          </li>
        ) : null}
      </ul>

      {confirm ? (
        <div role="alertdialog" aria-modal="true" aria-labelledby="del-title" className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-5">
          <div className="card w-full max-w-md p-6">
            <h2 id="del-title" className="text-xl font-black tracking-[-0.03em]">Delete {confirm.name}&rsquo;s profile?</h2>
            <p className="mt-2 text-sm text-muted">This permanently removes their measurements, fit notes, saved products and growth records from this device{`${"" }`}. You can export them first.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" className="btn-secondary btn-sm" onClick={() => exportData(confirm.id)}>Export first</button>
              <button type="button" className="btn-primary btn-sm !bg-rose-700" onClick={() => { deleteMember(confirm.id); setConfirm(null); }}>Delete permanently</button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setConfirm(null)}>Cancel</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
