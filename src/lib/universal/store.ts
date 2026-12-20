import {
  type ComparisonEntry,
  type FamilyState,
  type FeedbackEntry,
  type FeedbackMap,
  type GrowthRecord,
  type Member,
  type MemberData,
  type RecentRecommendation,
  DIMENSIONS,
  CATEGORY_IDS,
  FIT_PREFS,
  SEGMENTS,
  type CategoryId,
  type FeedbackValue,
  type Dimension,
} from "./types";
import { sanitizeMember } from "./measurements";
import { applyRecordToMember, isValidDate } from "./growth";

/**
 * FAMILY STORE
 * ------------
 * Pure, immutable state transitions for family Fit Passports. No React, no
 * storage, no network: everything here is unit-tested and shared between the
 * browser provider, the local adapter and the AWS Lambda.
 *
 * Every member has fully independent measurements, preferred fit, saved
 * products, Fit Memory, recommendations and growth records. Measurements are
 * never changed automatically (not by age, not by feedback, not by growth).
 */

export const MAX_MEMBERS = 12;
const MAX_FEEDBACK = 200;
const MAX_GROWTH = 120;
const MAX_SAVED = 200;

export type MemberInput = Pick<
  Member,
  "name" | "relation" | "segment" | "ageGroup" | "unit" | "measurements" | "fitPreference" | "shoppingFor" | "foot"
> & { isDemo?: boolean };

export function newId(prefix: string): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c && typeof c.randomUUID === "function") return `${prefix}-${c.randomUUID()}`;
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

export function emptyMemberData(): MemberData {
  return { saved: [], feedback: [], recents: [], comparisons: [], growth: [] };
}

export function emptyState(): FamilyState {
  return { version: 2, activeMemberId: null, members: [], data: {} };
}

export function getMember(state: FamilyState, id: string | null | undefined): Member | null {
  if (!id) return null;
  return state.members.find((m) => m.id === id) ?? null;
}

export function activeMember(state: FamilyState): Member | null {
  return getMember(state, state.activeMemberId) ?? state.members[0] ?? null;
}

export function dataFor(state: FamilyState, memberId: string): MemberData {
  return state.data[memberId] ?? emptyMemberData();
}

function withData(state: FamilyState, memberId: string, update: (d: MemberData) => MemberData): FamilyState {
  if (!getMember(state, memberId)) return state;
  return { ...state, data: { ...state.data, [memberId]: update(dataFor(state, memberId)) } };
}

export function addMember(state: FamilyState, input: MemberInput, now = new Date().toISOString()): { state: FamilyState; id: string | null } {
  if (state.members.length >= MAX_MEMBERS) return { state, id: null };
  const id = newId("member");
  const member = sanitizeMember({ ...input, id, createdAt: now, updatedAt: now });
  if (!member) return { state, id: null };
  return {
    id,
    state: {
      ...state,
      activeMemberId: state.activeMemberId && getMember(state, state.activeMemberId) ? state.activeMemberId : id,
      members: [...state.members, member],
      data: { ...state.data, [id]: emptyMemberData() },
    },
  };
}

export function updateMember(state: FamilyState, id: string, patch: Partial<MemberInput>, now = new Date().toISOString()): FamilyState {
  const current = getMember(state, id);
  if (!current) return state;
  const next = sanitizeMember({ ...current, ...patch, id, createdAt: current.createdAt, updatedAt: now });
  if (!next) return state;
  return { ...state, members: state.members.map((m) => (m.id === id ? next : m)) };
}

export function deleteMember(state: FamilyState, id: string): FamilyState {
  if (!getMember(state, id)) return state;
  const members = state.members.filter((m) => m.id !== id);
  const data = { ...state.data };
  delete data[id];
  const activeMemberId = state.activeMemberId === id ? (members[0]?.id ?? null) : state.activeMemberId;
  return { ...state, members, data, activeMemberId };
}

export function setActiveMember(state: FamilyState, id: string): FamilyState {
  return getMember(state, id) ? { ...state, activeMemberId: id } : state;
}

export function toggleSaved(state: FamilyState, memberId: string, itemId: string): FamilyState {
  return withData(state, memberId, (d) => {
    const exists = d.saved.includes(itemId);
    return { ...d, saved: exists ? d.saved.filter((s) => s !== itemId) : [itemId, ...d.saved].slice(0, MAX_SAVED) };
  });
}

export interface FeedbackInput {
  productId: string;
  productName: string;
  brandId: string;
  segment: FeedbackEntry["segment"];
  category: CategoryId;
  fitType: FeedbackEntry["fitType"];
  purchasedSize?: string;
  feedback: FeedbackMap;
  isSample?: boolean;
}

export function cleanFeedback(map: FeedbackMap): FeedbackMap {
  const out: FeedbackMap = {};
  for (const dim of DIMENSIONS) {
    const v = map[dim];
    if (v === "too-tight" || v === "perfect" || v === "too-loose" || v === "too-short" || v === "too-long") out[dim] = v;
  }
  return out;
}

export function addFeedback(state: FamilyState, memberId: string, input: FeedbackInput, now = new Date().toISOString()): FamilyState {
  const feedback = cleanFeedback(input.feedback);
  if (Object.keys(feedback).length === 0) return state;
  const entry: FeedbackEntry = {
    id: newId("feedback"),
    productId: input.productId,
    productName: input.productName.slice(0, 120),
    brandId: input.brandId,
    segment: input.segment,
    category: input.category,
    fitType: input.fitType,
    purchasedSize: input.purchasedSize?.slice(0, 12),
    feedback,
    createdAt: now,
    updatedAt: now,
    isSample: input.isSample ? true : undefined,
  };
  return withData(state, memberId, (d) => ({ ...d, feedback: [entry, ...d.feedback].slice(0, MAX_FEEDBACK) }));
}

export function updateFeedback(state: FamilyState, memberId: string, entryId: string, feedback: FeedbackMap, purchasedSize?: string, now = new Date().toISOString()): FamilyState {
  const cleaned = cleanFeedback(feedback);
  if (Object.keys(cleaned).length === 0) return state;
  return withData(state, memberId, (d) => ({
    ...d,
    feedback: d.feedback.map((e) => (e.id === entryId ? { ...e, feedback: cleaned, purchasedSize: purchasedSize ?? e.purchasedSize, updatedAt: now } : e)),
  }));
}

export function deleteFeedback(state: FamilyState, memberId: string, entryId: string): FamilyState {
  return withData(state, memberId, (d) => ({ ...d, feedback: d.feedback.filter((e) => e.id !== entryId) }));
}

export function recordRecent(state: FamilyState, memberId: string, rec: Omit<RecentRecommendation, "createdAt">, now = new Date().toISOString()): FamilyState {
  return withData(state, memberId, (d) => {
    const existing = d.recents.find((r) => r.productId === rec.productId);
    if (existing && existing.recommendedSize === rec.recommendedSize && existing.alternativeSize === rec.alternativeSize && existing.fitScore === rec.fitScore) return d;
    return { ...d, recents: [{ ...rec, createdAt: now }, ...d.recents.filter((r) => r.productId !== rec.productId)].slice(0, 8) };
  });
}

export function recordComparison(state: FamilyState, memberId: string, entry: Omit<ComparisonEntry, "id" | "createdAt">, now = new Date().toISOString()): FamilyState {
  return withData(state, memberId, (d) => {
    const key = (c: Pick<ComparisonEntry, "fromBrandId" | "fromSize" | "toBrandId" | "category" | "segment">) => `${c.fromBrandId}|${c.fromSize}|${c.toBrandId}|${c.category}|${c.segment}`;
    const rest = d.comparisons.filter((c) => key(c) !== key(entry));
    return { ...d, comparisons: [{ ...entry, id: newId("cmp"), createdAt: now }, ...rest].slice(0, 8) };
  });
}

export function clearRecents(state: FamilyState, memberId: string): FamilyState {
  return withData(state, memberId, (d) => ({ ...d, recents: [], comparisons: [] }));
}

export function addGrowth(state: FamilyState, memberId: string, record: Omit<GrowthRecord, "id">): FamilyState {
  if (!isValidDate(record.date)) return state;
  const r: GrowthRecord = { ...record, id: newId("growth") };
  return withData(state, memberId, (d) => ({ ...d, growth: [...d.growth, r].slice(-MAX_GROWTH) }));
}

export function deleteGrowth(state: FamilyState, memberId: string, recordId: string): FamilyState {
  return withData(state, memberId, (d) => ({ ...d, growth: d.growth.filter((g) => g.id !== recordId) }));
}

/** Explicit user action only. */
export function applyGrowthToPassport(state: FamilyState, memberId: string, recordId: string, now = new Date().toISOString()): FamilyState {
  const member = getMember(state, memberId);
  const record = dataFor(state, memberId).growth.find((g) => g.id === recordId);
  if (!member || !record) return state;
  const next = applyRecordToMember(member, record, now);
  return { ...state, members: state.members.map((m) => (m.id === memberId ? next : m)) };
}

/* ---------- Persistence helpers ---------- */

function isFeedbackValue(v: unknown): v is FeedbackValue {
  return v === "too-tight" || v === "perfect" || v === "too-loose" || v === "too-short" || v === "too-long";
}

function str(v: unknown, max = 120): string | null {
  return typeof v === "string" && v.length > 0 ? v.slice(0, max) : null;
}

function sanitizeFeedbackEntry(raw: unknown): FeedbackEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Record<string, unknown>;
  const id = str(c.id, 80);
  const productId = str(c.productId, 120);
  if (!id || !productId) return null;
  if (!(SEGMENTS as readonly string[]).includes(c.segment as string)) return null;
  if (!(CATEGORY_IDS as readonly string[]).includes(c.category as string)) return null;
  if (!c.feedback || typeof c.feedback !== "object") return null;
  const map: FeedbackMap = {};
  for (const dim of DIMENSIONS) {
    const v = (c.feedback as Record<string, unknown>)[dim];
    if (isFeedbackValue(v)) map[dim as Dimension] = v;
  }
  if (Object.keys(map).length === 0) return null;
  const now = new Date().toISOString();
  return {
    id,
    productId,
    productName: str(c.productName) ?? productId,
    brandId: str(c.brandId, 40) ?? "",
    segment: c.segment as FeedbackEntry["segment"],
    category: c.category as CategoryId,
    fitType: (FIT_PREFS as readonly string[]).includes(c.fitType as string) ? (c.fitType as FeedbackEntry["fitType"]) : "regular",
    purchasedSize: str(c.purchasedSize, 12) ?? undefined,
    feedback: map,
    createdAt: str(c.createdAt, 40) ?? now,
    updatedAt: str(c.updatedAt, 40) ?? now,
    isSample: c.isSample === true ? true : undefined,
  };
}

function sanitizeGrowthRecord(raw: unknown): GrowthRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Record<string, unknown>;
  const id = str(c.id, 80);
  const date = str(c.date, 10);
  if (!id || !date || !isValidDate(date)) return null;
  if (typeof c.heightCm !== "number" || !Number.isFinite(c.heightCm)) return null;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
  return {
    id,
    date,
    heightCm: c.heightCm,
    weightKg: num(c.weightKg),
    chestCm: num(c.chestCm),
    waistCm: num(c.waistCm),
    footLengthMm: num(c.footLengthMm),
    note: typeof c.note === "string" ? c.note.slice(0, 140) : undefined,
    isSample: c.isSample === true ? true : undefined,
  };
}

function sanitizeData(raw: unknown, isKnownId: (id: string) => boolean): MemberData {
  const out = emptyMemberData();
  if (!raw || typeof raw !== "object") return out;
  const c = raw as Record<string, unknown>;
  if (Array.isArray(c.saved)) out.saved = c.saved.filter((s): s is string => typeof s === "string" && isKnownId(s)).slice(0, MAX_SAVED);
  if (Array.isArray(c.feedback)) out.feedback = c.feedback.map(sanitizeFeedbackEntry).filter((e): e is FeedbackEntry => e !== null).slice(0, MAX_FEEDBACK);
  if (Array.isArray(c.recents)) {
    out.recents = c.recents
      .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
      .map((r) => ({
        productId: String(r.productId ?? ""),
        recommendedSize: String(r.recommendedSize ?? ""),
        alternativeSize: typeof r.alternativeSize === "string" ? r.alternativeSize : null,
        fitScore: typeof r.fitScore === "number" ? r.fitScore : 0,
        createdAt: typeof r.createdAt === "string" ? r.createdAt : new Date().toISOString(),
      }))
      .filter((r) => r.productId && r.recommendedSize && isKnownId(r.productId))
      .slice(0, 8);
  }
  if (Array.isArray(c.comparisons)) {
    out.comparisons = c.comparisons
      .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
      .filter((r) => typeof r.fromBrandId === "string" && typeof r.toBrandId === "string" && typeof r.fromSize === "string" && typeof r.toSize === "string" && (SEGMENTS as readonly string[]).includes(r.segment as string) && (CATEGORY_IDS as readonly string[]).includes(r.category as string))
      .map((r) => ({
        id: typeof r.id === "string" ? r.id : newId("cmp"),
        fromBrandId: r.fromBrandId as string,
        fromSize: r.fromSize as string,
        toBrandId: r.toBrandId as string,
        toSize: r.toSize as string,
        segment: r.segment as ComparisonEntry["segment"],
        category: r.category as CategoryId,
        score: typeof r.score === "number" ? r.score : 0,
        createdAt: typeof r.createdAt === "string" ? r.createdAt : new Date().toISOString(),
      }))
      .slice(0, 8);
  }
  if (Array.isArray(c.growth)) out.growth = c.growth.map(sanitizeGrowthRecord).filter((g): g is GrowthRecord => g !== null).slice(-MAX_GROWTH);
  return out;
}

/** Validate untrusted stored or received state. Anything malformed is dropped, never repaired by guessing. */
export function sanitizeState(raw: unknown, isKnownId: (id: string) => boolean = () => true): FamilyState {
  if (!raw || typeof raw !== "object") return emptyState();
  const c = raw as Record<string, unknown>;
  const members: Member[] = [];
  const seen = new Set<string>();
  if (Array.isArray(c.members)) {
    for (const m of c.members) {
      const member = sanitizeMember(m);
      if (member && !seen.has(member.id) && members.length < MAX_MEMBERS) {
        seen.add(member.id);
        members.push(member);
      }
    }
  }
  const data: Record<string, MemberData> = {};
  const rawData = c.data && typeof c.data === "object" ? (c.data as Record<string, unknown>) : {};
  for (const m of members) data[m.id] = sanitizeData(rawData[m.id], isKnownId);
  const active = typeof c.activeMemberId === "string" && seen.has(c.activeMemberId) ? c.activeMemberId : (members[0]?.id ?? null);
  return { version: 2, activeMemberId: active, members, data };
}

export interface ExportPayload {
  app: "FITVERSE";
  schemaVersion: 2;
  exportedAt: string;
  note: string;
  state: FamilyState;
}

export function exportState(state: FamilyState, memberId?: string, now = new Date().toISOString()): ExportPayload {
  const scoped = memberId
    ? ({ ...state, activeMemberId: memberId, members: state.members.filter((m) => m.id === memberId), data: Object.fromEntries(Object.entries(state.data).filter(([id]) => id === memberId)) } as FamilyState)
    : state;
  return {
    app: "FITVERSE",
    schemaVersion: 2,
    exportedAt: now,
    note: "FITVERSE data export. This file contains private body measurements, including children's. Store it securely.",
    state: scoped,
  };
}

export function stateSummary(state: FamilyState): { members: number; feedback: number; growth: number } {
  let feedback = 0;
  let growth = 0;
  for (const d of Object.values(state.data)) {
    feedback += d.feedback.length;
    growth += d.growth.length;
  }
  return { members: state.members.length, feedback, growth };
}
