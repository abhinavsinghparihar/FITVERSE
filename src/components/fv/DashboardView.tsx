"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { Cloud, Download, Pencil, Trash2 } from "lucide-react";
import { PRODUCT_MAP, SHOE_MAP, SHOES, PRODUCTS } from "@/data/universal/catalog";
import { UBRAND_MAP } from "@/data/universal/brands";
import { DIMENSION_LABELS, rankProducts } from "@/lib/universal/engine";
import { rankShoes } from "@/lib/universal/footwear";
import { completeness, fieldsFor, measurementLabel } from "@/lib/universal/measurements";
import { AGE_GROUP_LABELS, FEEDBACK_LABELS, FIT_PREF_LABELS, SEGMENT_LABELS, SHOPPING_FOCUS_LABELS, categoryLabel, focusForCategory, type Dimension, CATEGORY_DEFS } from "@/lib/universal/types";
import { formatFoot, formatLength, formatWeight } from "@/lib/universal/units";
import { useFamily } from "./FamilyProvider";
import { FamilyGrid } from "./FamilyGrid";
import { FeedbackForm } from "./FeedbackForm";
import { MemberSwitcher } from "./MemberSwitcher";
import { ProductTile, ShoeTile } from "./ProductTile";
import { CompatChip, DemoTag, EmptyPassport, PageHeader } from "./ui";

function Section({ id, title, children, action }: { id: string; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28">
      <div className="flex items-end justify-between gap-3">
        <h2 className="text-2xl font-black tracking-[-0.04em]">{title}</h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function DashboardView() {
  const f = useFamily();
  const { hydrated, active, activeData, isDemo, members, updateMember, toggleSaved, isSaved, updateFeedback, deleteFeedback, clearRecents, exportData, deleteAllData, deleteMember, backend, auth, exitDemo } = f;
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);

  const picks = useMemo(() => {
    if (!active) return [];
    const pool = PRODUCTS.filter((p) => (p.segment === active.segment || (p.segment === "unisex" && active.segment !== "kids")) && active.shoppingFor.includes(focusForCategory(p.category)));
    const ranked = rankProducts(active, pool, activeData.feedback);
    const seen = new Set<string>();
    const out: typeof ranked = [];
    for (const r of ranked) {
      if (!r.result.available || seen.has(r.product.category)) continue;
      seen.add(r.product.category);
      out.push(r);
      if (out.length === 6) break;
    }
    return out;
  }, [active, activeData.feedback]);

  const shoePicks = useMemo(() => (active && active.shoppingFor.includes("footwear") ? rankShoes(active, SHOES.filter((s) => s.segment === active.segment || (s.segment === "unisex" && active.segment !== "kids"))).filter((r) => r.result.available).slice(0, 2) : []), [active]);

  if (!hydrated) return null;

  if (members.length === 0) {
    return (
      <div className="pb-24">
        <PageHeader eyebrow="Dashboard" title="Your Fit Passport" accent="lives here." />
        <div className="section-shell mt-8"><EmptyPassport /></div>
      </div>
    );
  }

  const unit = active?.unit ?? "cm";
  const fields = active ? fieldsFor(active.segment, ["tops", "bottoms", ...(active.segment === "women" || active.segment === "kids" ? (["dresses"] as const) : [])]) : [];
  const savedItems = activeData.saved;
  const lastCompare = activeData.comparisons;

  return (
    <div className="pb-24">
      <PageHeader eyebrow={isDemo ? "Dashboard · DEMO DATA" : "Dashboard"} title="My Fit Passport" accent={active ? `for ${active.name}.` : undefined}>
        One passport per person. Everything below belongs to the profile you choose.
      </PageHeader>
      <div className="section-shell mt-8 space-y-12">
        <MemberSwitcher />

        {active ? (
          <Section id="passport" title="My Fit Passport" action={!isDemo ? <Link href={`/passport?member=${active.id}`} className="btn-secondary btn-sm"><Pencil size={13} /> Edit</Link> : <DemoTag />}>
            <div className="card grid gap-6 p-6 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="text-3xl font-black tracking-[-0.05em]">{active.name}</p>
                <p className="mt-1 text-sm text-muted">{SEGMENT_LABELS[active.segment]}{active.ageGroup ? ` · ${AGE_GROUP_LABELS[active.ageGroup]}` : ""} · {FIT_PREF_LABELS[active.fitPreference]} fit</p>
                <div className="mt-4 flex flex-wrap gap-1.5">{active.shoppingFor.map((s) => <span key={s} className="chip">{SHOPPING_FOCUS_LABELS[s]}</span>)}</div>
                <div className="mt-5">
                  <div className="flex justify-between text-xs text-muted"><span>Completeness</span><span>{completeness(active)}%</span></div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-black/10"><div className="h-full rounded-full bg-accent" style={{ width: `${completeness(active)}%` }} /></div>
                </div>
                {active.segment === "kids" ? <Link href="/growth" className="link-underline mt-5 text-sm">Open growth tracker</Link> : null}
              </div>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3 lg:col-span-8">
                {fields.map((fd) => {
                  const v = active.measurements[fd.key];
                  return (
                    <div key={fd.key}>
                      <dt className="label-xs">{measurementLabel(fd.key, active.segment)}</dt>
                      <dd className="mt-1 font-semibold">{v === undefined ? <span className="font-normal text-muted">skipped</span> : fd.kind === "weight" ? formatWeight(v, unit) : formatLength(v, unit)}</dd>
                    </div>
                  );
                })}
                {active.shoppingFor.includes("footwear") ? (
                  <div><dt className="label-xs">Foot length</dt><dd className="mt-1 font-semibold">{active.foot.lengthMm === undefined ? <span className="font-normal text-muted">skipped</span> : formatFoot(active.foot.lengthMm, unit)}</dd></div>
                ) : null}
              </dl>
            </div>
          </Section>
        ) : null}

        <Section id="family" title="Family profiles" action={<Link href="/family" className="link-underline text-sm">Manage</Link>}>
          <FamilyGrid showActions={false} />
        </Section>

        {active ? (
          <Section id="recommended" title="Recommended sizes">
            {picks.length === 0 && shoePicks.length === 0 ? (
              <p className="card p-6 text-sm text-muted">Not enough information to recommend reliable sizes yet. Add more measurements from <Link href={`/passport?member=${active.id}`} className="font-semibold text-accent">Edit</Link>.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {picks.map((r) => <ProductTile key={r.product.id} product={r.product} result={r.result} saved={isSaved(r.product.id)} onToggleSave={() => toggleSaved(r.product.id)} />)}
                {shoePicks.map((r) => <ShoeTile key={r.shoe.id} shoe={r.shoe} result={r.result} saved={isSaved(r.shoe.id)} onToggleSave={() => toggleSaved(r.shoe.id)} />)}
              </div>
            )}
            <p className="mt-3 text-xs text-muted">Scores compare your measurements with product measurements. They are not a probability of fit.</p>
          </Section>
        ) : null}

        {active ? (
          <Section id="saved" title="Saved products">
            {savedItems.length === 0 ? <p className="card p-6 text-sm text-muted">Tap the heart on any product to save it for {active.name}.</p> : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {savedItems.map((id) => {
                  const p = PRODUCT_MAP[id];
                  if (p) {
                    const r = rankProducts(active, [p], activeData.feedback)[0].result;
                    return <ProductTile key={id} product={p} result={r} saved onToggleSave={() => toggleSaved(id)} />;
                  }
                  const s = SHOE_MAP[id];
                  if (s) return <ShoeTile key={id} shoe={s} result={rankShoes(active, [s])[0].result} saved onToggleSave={() => toggleSaved(id)} />;
                  return null;
                })}
              </div>
            )}
          </Section>
        ) : null}

        {active ? (
          <Section id="recent" title="Recent comparisons" action={activeData.recents.length + lastCompare.length > 0 ? <button type="button" className="text-sm text-muted underline-offset-4 hover:underline" onClick={clearRecents}>Clear</button> : undefined}>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="card p-5">
                <p className="label-xs">Size lookups</p>
                {activeData.recents.length === 0 ? <p className="mt-3 text-sm text-muted">Open a product to see it here.</p> : (
                  <ul className="mt-3 divide-y divide-border text-sm">
                    {activeData.recents.map((r) => {
                      const p = PRODUCT_MAP[r.productId];
                      if (!p) return null;
                      return <li key={r.productId} className="flex items-center justify-between gap-3 py-2.5"><Link href={`/shop/${p.slug}`} className="font-medium hover:text-accent">{UBRAND_MAP[p.brandId]?.name} {p.name}</Link><span className="shrink-0 text-muted">Size {r.recommendedSize} · {r.fitScore}/100</span></li>;
                    })}
                  </ul>
                )}
              </div>
              <div className="card p-5">
                <p className="label-xs">Brand-to-brand</p>
                {lastCompare.length === 0 ? <p className="mt-3 text-sm text-muted">Use the <Link href="/compare" className="font-semibold text-accent">Size Translator</Link> and save a result.</p> : (
                  <ul className="mt-3 divide-y divide-border text-sm">
                    {lastCompare.map((c) => <li key={c.id} className="flex items-center justify-between gap-3 py-2.5"><span>{UBRAND_MAP[c.fromBrandId]?.name} {c.fromSize} → {UBRAND_MAP[c.toBrandId]?.name} {c.toSize}</span><span className="shrink-0 text-muted">{categoryLabel(c.category)} · {c.score}/100</span></li>)}
                  </ul>
                )}
              </div>
            </div>
          </Section>
        ) : null}

        {active ? (
          <Section id="memory" title="Fit Memory">
            <p className="max-w-2xl text-sm text-muted">Your feedback fine-tunes future recommendations for {active.name}. It never changes body measurements. Edit or delete any note at any time.</p>
            {activeData.feedback.length === 0 ? <p className="card mt-4 p-6 text-sm text-muted">No fit notes yet. After buying something, add feedback on its product page.</p> : (
              <ul className="mt-4 grid gap-4 lg:grid-cols-2">
                {activeData.feedback.map((e) => {
                  const dims = CATEGORY_DEFS[e.category].scored as Dimension[];
                  return (
                    <li key={e.id} className="card p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold">{e.productName} {e.isSample ? <DemoTag className="ml-1" /> : null}</p>
                          <p className="text-xs text-muted">{UBRAND_MAP[e.brandId]?.name} · {categoryLabel(e.category)} · {e.purchasedSize ? `size ${e.purchasedSize}` : "size not noted"}</p>
                        </div>
                        <div className="flex gap-1">
                          <button type="button" aria-label="Edit feedback" className="rounded-full p-1.5 hover:bg-secondary" onClick={() => setEditing(editing === e.id ? null : e.id)}><Pencil size={14} /></button>
                          <button type="button" aria-label="Delete feedback" className="rounded-full p-1.5 hover:bg-secondary" onClick={() => deleteFeedback(e.id)}><Trash2 size={14} /></button>
                        </div>
                      </div>
                      {editing === e.id ? (
                        <div className="mt-4"><FeedbackForm dims={dims} sizes={PRODUCT_MAP[e.productId]?.availableSizes ?? []} initial={e.feedback} initialSize={e.purchasedSize} submitLabel="Update" onSubmit={(m, s) => { updateFeedback(e.id, m, s); setEditing(null); }} onCancel={() => setEditing(null)} /></div>
                      ) : (
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {(Object.keys(e.feedback) as Dimension[]).map((d) => <li key={d}><CompatChip level={e.feedback[d] === "perfect" ? "High" : "Medium"}>{DIMENSION_LABELS[d]}: {FEEDBACK_LABELS[e.feedback[d]!]}</CompatChip></li>)}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        ) : null}

        <Section id="settings" title="Measurement settings & privacy">
          <div className="grid gap-4 lg:grid-cols-2">
            {active ? (
              <div className="card p-5">
                <p className="label-xs">Units for {active.name}</p>
                <div className="mt-3 inline-flex rounded-full border border-border bg-white p-1" role="group" aria-label="Units">
                  {(["cm", "in"] as const).map((u) => <button key={u} type="button" aria-pressed={active.unit === u} onClick={() => updateMember(active.id, { unit: u })} className={`rounded-full px-4 py-1.5 text-sm font-medium ${active.unit === u ? "bg-foreground text-background" : "text-muted"}`}>{u === "cm" ? "Centimetres / kg" : "Inches / lb"}</button>)}
                </div>
                <p className="mt-3 text-xs text-muted">Measurements are stored in centimetres and converted for display, so switching units never changes your values.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" className="btn-secondary btn-sm" onClick={() => exportData(active.id)}><Download size={13} /> Export this profile</button>
                  {!isDemo ? <button type="button" className="btn-ghost btn-sm text-rose-700" onClick={() => { if (window.confirm(`Delete ${active.name}'s profile and all its data?`)) deleteMember(active.id); }}><Trash2 size={13} /> Delete profile</button> : null}
                </div>
              </div>
            ) : null}
            <div className="card p-5">
              <p className="label-xs">Privacy & data</p>
              <p className="mt-3 text-sm text-muted">Body measurements and children&rsquo;s profiles are private. {backend.mode === "local" ? "They are stored only in this browser." : backend.mode === "mock-aws" ? "They sync to a mock in-memory cloud for testing." : "When you sign in, they sync to your own account only."}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className="btn-secondary btn-sm" onClick={() => exportData()}><Download size={13} /> Export everything</button>
                {!confirmAll ? (
                  <button type="button" className="btn-ghost btn-sm text-rose-700" onClick={() => setConfirmAll(true)}><Trash2 size={13} /> Delete all my data</button>
                ) : (
                  <span className="flex items-center gap-2 text-sm">Sure? <button type="button" className="btn-primary btn-sm !bg-rose-700" onClick={() => { deleteAllData(); setConfirmAll(false); }}>Yes, delete</button><button type="button" className="btn-ghost btn-sm" onClick={() => setConfirmAll(false)}>No</button></span>
                )}
              </div>
              {backend.warning ? <p className="mt-3 text-xs text-amber-800">{backend.warning}</p> : null}
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4 text-sm">
                <Cloud size={16} className="text-accent" />
                {backend.mode === "aws" ? (
                  auth.signedIn ? <><span>Signed in{auth.email ? ` as ${auth.email}` : ""}{auth.syncing ? " · syncing…" : ""}</span><button type="button" className="btn-ghost btn-sm" onClick={auth.signOut}>Sign out</button></> : <><span>Local mode. Sign in to back up your passports.</span><button type="button" className="btn-secondary btn-sm" onClick={auth.signIn}>Sign in</button></>
                ) : backend.mode === "mock-aws" ? <span>Mock AWS backend (testing only)</span> : <span className="text-muted">Local mode. AWS sign-in is not configured.</span>}
              </div>
              {auth.syncError ? <p className="mt-2 text-xs text-rose-700">Cloud sync problem: {auth.syncError}</p> : null}
            </div>
          </div>
          {isDemo ? <p className="mt-4 text-sm text-muted">You are viewing DEMO DATA. <button type="button" className="font-semibold text-accent underline-offset-4 hover:underline" onClick={exitDemo}>Switch to my own profiles</button></p> : null}
        </Section>
      </div>
    </div>
  );
}
