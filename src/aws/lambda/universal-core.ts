/**
 * FITVERSE v2 API core (no AWS SDK imports, so it is unit-testable anywhere).
 * Identity always comes from the Cognito authorizer's verified `sub` claim,
 * never from the request body, so users can only reach their own data.
 */
import { discoverApi, footwearApi, recommendApi, translateApi, type ApiResult } from "../../lib/universal/api";
import { PRODUCT_MAP, SHOE_MAP } from "../../data/universal/catalog";
import { exportState, sanitizeState } from "../../lib/universal/store";
import type { FamilyState } from "../../lib/universal/types";

export interface ApiEvent {
  httpMethod?: string;
  resource?: string;
  path?: string;
  body?: string | null;
  isBase64Encoded?: boolean;
  requestContext?: { authorizer?: { claims?: Record<string, string> } };
}

export interface ApiResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

export interface StateRepo {
  load(userId: string): Promise<FamilyState | null>;
  save(userId: string, state: FamilyState): Promise<void>;
  deleteAll(userId: string): Promise<void>;
}

export class MemoryRepo implements StateRepo {
  readonly rows = new Map<string, string>();
  async load(userId: string) {
    const raw = this.rows.get(userId);
    return raw ? (JSON.parse(raw) as FamilyState) : null;
  }
  async save(userId: string, state: FamilyState) {
    this.rows.set(userId, JSON.stringify(state));
  }
  async deleteAll(userId: string) {
    this.rows.delete(userId);
  }
}

export const MAX_BODY_BYTES = 900_000;
const isKnownId = (id: string) => Boolean(PRODUCT_MAP[id] || SHOE_MAP[id]);

function respond(status: number, body: unknown, allowOrigin = process.env.ALLOWED_ORIGIN ?? "*"): ApiResponse {
  return {
    statusCode: status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": allowOrigin,
      "X-Content-Type-Options": "nosniff",
    },
    body: JSON.stringify(body),
  };
}

function parseBody(event: ApiEvent): { ok: true; value: unknown } | { ok: false; response: ApiResponse } {
  if (!event.body) return { ok: true, value: {} };
  const text = event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : event.body;
  if (text.length > MAX_BODY_BYTES) return { ok: false, response: respond(413, { error: "Request body is too large." }) };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, response: respond(400, { error: "Body must be valid JSON." }) };
  }
}

function toResponse(result: ApiResult): ApiResponse {
  return respond(result.status, result.body);
}

export async function route(event: ApiEvent, repo: StateRepo): Promise<ApiResponse> {
  const method = (event.httpMethod ?? "GET").toUpperCase();
  const path = (event.resource ?? event.path ?? "").replace(/\/+$/, "");
  if (method === "OPTIONS") return respond(204, {});

  const userId = event.requestContext?.authorizer?.claims?.sub;
  if (!userId || typeof userId !== "string") return respond(401, { error: "Not authenticated." });

  const is = (suffix: string) => path.endsWith(suffix);

  try {
    if (is("/v2/state") && method === "GET") {
      const state = await repo.load(userId);
      return state ? respond(200, { state }) : respond(404, { error: "No data yet." });
    }
    if (is("/v2/state") && method === "PUT") {
      const body = parseBody(event);
      if (!body.ok) return body.response;
      const raw = (body.value as { state?: unknown }).state;
      if (!raw || typeof raw !== "object") return respond(400, { error: "state is required." });
      const state = sanitizeState(raw, isKnownId);
      await repo.save(userId, state);
      return respond(200, { ok: true, members: state.members.length });
    }
    if (is("/v2/export") && method === "GET") {
      const state = (await repo.load(userId)) ?? sanitizeState({});
      return respond(200, exportState(state));
    }
    if (is("/v2/account") && method === "DELETE") {
      await repo.deleteAll(userId);
      return respond(200, { ok: true });
    }
    if (method === "POST") {
      const body = parseBody(event);
      if (!body.ok) return body.response;
      if (is("/v2/recommend")) return toResponse(recommendApi(body.value));
      if (is("/v2/footwear")) return toResponse(footwearApi(body.value));
      if (is("/v2/translate")) return toResponse(translateApi(body.value));
      if (is("/v2/discover")) return toResponse(discoverApi(body.value));
    }
    return respond(404, { error: "Not found." });
  } catch (error) {
    console.error("fitverse-v2 error", error instanceof Error ? error.message : error);
    return respond(500, { error: "Internal error." });
  }
}
