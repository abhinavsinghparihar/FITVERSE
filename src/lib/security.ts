import { NextResponse } from "next/server";

/**
 * Small, dependency-free API guard used by every POST route.
 * - same-origin check (blocks cross-site form/fetch abuse)
 * - JSON content-type enforcement
 * - request-size cap (header + actual body)
 * - per-client fixed-window rate limit
 *
 * The in-memory limiter is per server instance. On AWS, put API Gateway
 * throttling / AWS WAF in front for a shared, distributed limit.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5000;

export interface GuardOptions {
  route: string;
  limit?: number;
  windowMs?: number;
  maxBytes?: number;
}

export type GuardResult = { ok: true; body: unknown } | { ok: false; response: NextResponse };

function fail(error: string, status: number, headers?: Record<string, string>): GuardResult {
  return { ok: false, response: NextResponse.json({ ok: false, error }, { status, headers }) };
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const real = request.headers.get("x-real-ip")?.trim();
  return (forwarded || real || "local").slice(0, 64);
}

function sweep(now: number): void {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  if (buckets.size >= MAX_BUCKETS) buckets.clear();
}

export async function readGuardedJson(request: Request, options: GuardOptions): Promise<GuardResult> {
  const { route, limit = 60, windowMs = 60_000, maxBytes = 64 * 1024 } = options;

  const origin = request.headers.get("origin");
  if (origin) {
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      return fail("Invalid origin.", 403);
    }
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (host && originHost !== host) return fail("Cross-origin requests are not allowed.", 403);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return fail("Content-Type must be application/json.", 415);
  }

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > maxBytes) return fail("Request body is too large.", 413);

  const now = Date.now();
  sweep(now);
  const key = `${route}:${clientKey(request)}`;
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    bucket.count += 1;
    if (bucket.count > limit) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      return fail("Too many requests. Please slow down.", 429, { "Retry-After": String(retryAfter) });
    }
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return fail("Could not read request body.", 400);
  }
  if (new TextEncoder().encode(text).length > maxBytes) return fail("Request body is too large.", 413);

  try {
    return { ok: true, body: JSON.parse(text) as unknown };
  } catch {
    return fail("Request body must be valid JSON.", 400);
  }
}
