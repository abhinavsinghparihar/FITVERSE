import { getProduct, getShoe, PRODUCTS } from "../../data/universal/catalog";
import { recommendForProduct } from "./engine";
import { recommendShoe } from "./footwear";
import { findProducts, parseFitQuery } from "./finder";
import { sanitizeMember, validateMeasurements } from "./measurements";
import { sanitizeState } from "./store";
import { translateSize } from "./translator";
import { CATEGORY_IDS, SEGMENTS, type CategoryId, type FeedbackEntry, type Member, type Segment } from "./types";

/**
 * Transport-independent request handlers shared by the Next.js /api/v2 routes
 * and the AWS Lambda. They validate untrusted input, call the deterministic
 * engines and never touch storage or the network.
 */

export interface ApiResult {
  status: number;
  body: unknown;
}

const fail = (status: number, message: string, details?: unknown): ApiResult => ({ status, body: { error: message, ...(details ? { details } : {}) } });

function asObject(body: unknown): Record<string, unknown> | null {
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
}

function readMember(raw: unknown): { member: Member } | { error: ApiResult } {
  const obj = asObject(raw);
  if (!obj) return { error: fail(400, "A member object is required.") };
  const member = sanitizeMember({ ...obj, id: typeof obj.id === "string" && obj.id ? obj.id : "request" });
  if (!member) return { error: fail(400, "The member is invalid.") };
  const check = validateMeasurements(member.segment, member.measurements, [], {
    ageGroup: member.ageGroup,
    footLengthMm: member.foot.lengthMm,
    footWidthMm: member.foot.widthMm,
  });
  const errors = Object.fromEntries(Object.entries(check.errors).filter(([key]) => key !== "ageGroup"));
  if (Object.keys(errors).length > 0) return { error: fail(400, "Some measurements are outside the valid range.", errors) };
  return { member };
}

function readMemory(raw: unknown, member: Member): FeedbackEntry[] {
  if (!Array.isArray(raw)) return [];
  const state = sanitizeState({ members: [member], data: { [member.id]: { feedback: raw.slice(0, 200) } } });
  return state.data[member.id]?.feedback ?? [];
}

export function recommendApi(body: unknown): ApiResult {
  const obj = asObject(body);
  if (!obj) return fail(400, "A JSON object is required.");
  const m = readMember(obj.member);
  if ("error" in m) return m.error;
  if (typeof obj.productId !== "string") return fail(400, "productId is required.");
  const product = getProduct(obj.productId);
  if (!product) return fail(404, "Unknown product.");
  return { status: 200, body: { data: recommendForProduct(m.member, product, readMemory(obj.memory, m.member)) } };
}

export function footwearApi(body: unknown): ApiResult {
  const obj = asObject(body);
  if (!obj) return fail(400, "A JSON object is required.");
  const m = readMember(obj.member);
  if ("error" in m) return m.error;
  if (typeof obj.shoeId !== "string") return fail(400, "shoeId is required.");
  const shoe = getShoe(obj.shoeId);
  if (!shoe) return fail(404, "Unknown shoe.");
  return { status: 200, body: { data: recommendShoe(m.member, shoe) } };
}

export function translateApi(body: unknown): ApiResult {
  const obj = asObject(body);
  if (!obj) return fail(400, "A JSON object is required.");
  const { segment, category, fromBrandId, fromSize, toBrandId } = obj;
  if (typeof segment !== "string" || !(SEGMENTS as readonly string[]).includes(segment)) return fail(400, "Invalid segment.");
  if (typeof category !== "string" || !(CATEGORY_IDS as readonly string[]).includes(category)) return fail(400, "Invalid category.");
  if (typeof fromBrandId !== "string" || typeof toBrandId !== "string" || typeof fromSize !== "string") return fail(400, "fromBrandId, fromSize and toBrandId are required.");
  const result = translateSize({ segment: segment as Segment, category: category as CategoryId, fromBrandId, fromSize: fromSize.slice(0, 12), toBrandId });
  return result.ok ? { status: 200, body: { data: result } } : fail(422, result.reason);
}

export function discoverApi(body: unknown): ApiResult {
  const obj = asObject(body);
  if (!obj) return fail(400, "A JSON object is required.");
  if (typeof obj.query !== "string" || obj.query.trim().length === 0) return fail(400, "query is required.");
  const parsed = parseFitQuery(obj.query);
  let member: Member | null = null;
  let memory: FeedbackEntry[] = [];
  if (obj.member !== undefined && obj.member !== null) {
    const m = readMember(obj.member);
    if ("error" in m) return m.error;
    member = m.member;
    memory = readMemory(obj.memory, member);
  }
  const rows = findProducts(member, PRODUCTS, parsed.filters, memory).slice(0, 24);
  return {
    status: 200,
    body: {
      data: {
        understood: parsed.understood,
        ignored: parsed.ignored,
        total: rows.length,
        results: rows.map((r) => ({
          productId: r.product.id,
          name: r.product.name,
          brandId: r.product.brandId,
          verificationStatus: r.product.verificationStatus,
          recommendedSize: r.result.available ? r.result.recommendedSize : null,
          fitScore: r.result.available ? r.result.fitScore : null,
          reasons: r.reasons,
        })),
      },
    },
  };
}
