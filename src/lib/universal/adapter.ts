import type { FamilyState } from "./types";
import { emptyState, sanitizeState } from "./store";
import type { UnivResult } from "./engine";
import type { Member, FeedbackEntry } from "./types";

/**
 * API ADAPTER ARCHITECTURE
 * ------------------------
 * The UI never talks to storage or AWS directly. It talks to a StorageAdapter.
 *
 *   LocalStorageAdapter   default. Data stays in the browser.
 *   MockCloudAdapter      in-memory stand-in for AWS (tests and "mock-aws" mode).
 *   ApiGatewayAdapter     real HTTPS calls to Amazon API Gateway with a Cognito ID token.
 *
 * Choose with NEXT_PUBLIC_FITVERSE_BACKEND = local | mock-aws | aws.
 * No AWS secret ever appears in frontend code: only the public API URL and
 * public Cognito app-client settings are used.
 */

export interface StorageAdapter {
  readonly name: "local" | "mock-aws" | "aws";
  load(): Promise<FamilyState | null>;
  save(state: FamilyState): Promise<void>;
  deleteAll(): Promise<void>;
}

interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class LocalStorageAdapter implements StorageAdapter {
  readonly name = "local" as const;
  constructor(private storage: KeyValueStorage, private key: string, private isKnownId: (id: string) => boolean = () => true) {}

  async load(): Promise<FamilyState | null> {
    try {
      const raw = this.storage.getItem(this.key);
      if (!raw) return null;
      return sanitizeState(JSON.parse(raw), this.isKnownId);
    } catch {
      return null;
    }
  }

  async save(state: FamilyState): Promise<void> {
    try {
      this.storage.setItem(this.key, JSON.stringify(state));
    } catch {
      // Storage may be blocked or full. The app keeps working in memory.
    }
  }

  async deleteAll(): Promise<void> {
    try {
      this.storage.removeItem(this.key);
    } catch {
      // ignore
    }
  }
}

/** Process-wide fake cloud used by tests and "mock-aws" mode. Keyed by user id to prove isolation. */
const MOCK_CLOUD = new Map<string, string>();

export class MockCloudAdapter implements StorageAdapter {
  readonly name = "mock-aws" as const;
  constructor(private userId: string, private cloud: Map<string, string> = MOCK_CLOUD) {}

  async load(): Promise<FamilyState | null> {
    const raw = this.cloud.get(this.userId);
    return raw ? sanitizeState(JSON.parse(raw)) : null;
  }

  async save(state: FamilyState): Promise<void> {
    this.cloud.set(this.userId, JSON.stringify(state));
  }

  async deleteAll(): Promise<void> {
    this.cloud.delete(this.userId);
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export class ApiGatewayAdapter implements StorageAdapter {
  readonly name = "aws" as const;
  private base: string;

  constructor(baseUrl: string, private getToken: () => Promise<string | null>, private fetchImpl: FetchLike = (i, init) => fetch(i, init)) {
    this.base = baseUrl.replace(/\/+$/, "");
  }

  private async request(method: string, path: string, body?: unknown): Promise<unknown> {
    const token = await this.getToken();
    if (!token) throw new ApiError(401, "Not signed in.");
    const response = await this.fetchImpl(`${this.base}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new ApiError(response.status, `Request failed (${response.status}).`);
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }

  async load(): Promise<FamilyState | null> {
    const data = (await this.request("GET", "/v2/state")) as { state?: unknown } | null;
    if (!data || !data.state) return null;
    return sanitizeState(data.state);
  }

  async save(state: FamilyState): Promise<void> {
    await this.request("PUT", "/v2/state", { state });
  }

  async deleteAll(): Promise<void> {
    await this.request("DELETE", "/v2/account");
  }

  /** Server-side recommendation (same deterministic engine, running in Lambda). */
  async recommendRemote(member: Member, productId: string, memory: FeedbackEntry[]): Promise<UnivResult> {
    const data = (await this.request("POST", "/v2/recommend", { member, productId, memory })) as { data?: UnivResult } | null;
    if (!data?.data) throw new ApiError(502, "Empty recommendation response.");
    return data.data;
  }
}

export interface BackendConfig {
  mode: "local" | "mock-aws" | "aws";
  apiUrl?: string;
  cognito?: { domain: string; clientId: string; redirectUri: string; logoutUri: string };
  /** Human-readable reason when the requested mode could not be activated. */
  warning?: string;
}

export function resolveBackendConfig(env: Record<string, string | undefined>, origin = ""): BackendConfig {
  const requested = env.NEXT_PUBLIC_FITVERSE_BACKEND;
  if (requested === "mock-aws") return { mode: "mock-aws" };
  if (requested !== "aws") return { mode: "local" };
  const apiUrl = env.NEXT_PUBLIC_FITVERSE_API_URL;
  const domain = env.NEXT_PUBLIC_COGNITO_DOMAIN;
  const clientId = env.NEXT_PUBLIC_COGNITO_CLIENT_ID;
  if (!apiUrl || !domain || !clientId) {
    return { mode: "local", warning: "AWS mode was requested but NEXT_PUBLIC_FITVERSE_API_URL, NEXT_PUBLIC_COGNITO_DOMAIN or NEXT_PUBLIC_COGNITO_CLIENT_ID is missing. Running in local mode." };
  }
  return {
    mode: "aws",
    apiUrl,
    cognito: {
      domain: domain.replace(/^https?:\/\//, "").replace(/\/+$/, ""),
      clientId,
      redirectUri: env.NEXT_PUBLIC_COGNITO_REDIRECT_URI ?? `${origin}/auth/callback`,
      logoutUri: env.NEXT_PUBLIC_COGNITO_LOGOUT_URI ?? `${origin}/`,
    },
  };
}

export { emptyState };
