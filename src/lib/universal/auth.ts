/**
 * COGNITO HOSTED-UI SIGN-IN (OAuth 2.0 code flow with PKCE)
 * ---------------------------------------------------------
 * Dependency-free: no AWS SDK and no secrets in the browser. The Cognito app
 * client must be a PUBLIC client (no client secret). Tokens are kept in
 * sessionStorage for the browser tab only.
 *
 * NOTE: this flow has not been run against a live Cognito user pool in this
 * build. Its pure helpers (PKCE, URL building, JWT decoding) are unit-tested.
 */

export interface CognitoConfig {
  domain: string; // e.g. fitverse-123.auth.ap-south-1.amazoncognito.com
  clientId: string;
  redirectUri: string;
  logoutUri: string;
  scopes?: string[];
}

export interface Session {
  idToken: string;
  refreshToken?: string;
  expiresAt: number; // epoch ms
  sub: string;
  email?: string;
}

interface SessionStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const SESSION_KEY = "fitverse:v2:session";
const PKCE_KEY = "fitverse:v2:pkce";

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomString(length = 64, cryptoImpl: Crypto = globalThis.crypto): string {
  const bytes = new Uint8Array(length);
  cryptoImpl.getRandomValues(bytes);
  return base64Url(bytes).slice(0, length);
}

export async function pkceChallenge(verifier: string, cryptoImpl: Crypto = globalThis.crypto): Promise<string> {
  const digest = await cryptoImpl.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const padded = parts[1].replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(parts[1].length / 4) * 4, "=");
    const json = decodeURIComponent(escape(atob(padded)));
    const parsed: unknown = JSON.parse(json);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function buildAuthorizeUrl(config: CognitoConfig, challenge: string, state: string): string {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: (config.scopes ?? ["openid", "email", "profile"]).join(" "),
    state,
    code_challenge_method: "S256",
    code_challenge: challenge,
  });
  return `https://${config.domain}/oauth2/authorize?${params.toString()}`;
}

export function buildLogoutUrl(config: CognitoConfig): string {
  const params = new URLSearchParams({ client_id: config.clientId, logout_uri: config.logoutUri });
  return `https://${config.domain}/logout?${params.toString()}`;
}

export function sessionFromTokens(tokens: { id_token?: string; refresh_token?: string; expires_in?: number }, previousRefresh?: string, now = Date.now()): Session | null {
  if (!tokens.id_token) return null;
  const payload = decodeJwtPayload(tokens.id_token);
  const sub = payload && typeof payload.sub === "string" ? payload.sub : null;
  if (!sub) return null;
  const expClaim = payload && typeof payload.exp === "number" ? payload.exp * 1000 : null;
  const expiresAt = expClaim ?? now + (tokens.expires_in ?? 3600) * 1000;
  return {
    idToken: tokens.id_token,
    refreshToken: tokens.refresh_token ?? previousRefresh,
    expiresAt,
    sub,
    email: payload && typeof payload.email === "string" ? payload.email : undefined,
  };
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export class CognitoAuth {
  private session: Session | null = null;

  constructor(
    private config: CognitoConfig,
    private store: SessionStore,
    private fetchImpl: FetchLike = (i, init) => fetch(i, init),
    private navigate: (url: string) => void = (url) => {
      window.location.assign(url);
    },
  ) {
    this.session = this.readSession();
  }

  private readSession(): Session | null {
    try {
      const raw = this.store.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<Session>;
      if (typeof parsed.idToken === "string" && typeof parsed.sub === "string" && typeof parsed.expiresAt === "number") return parsed as Session;
    } catch {
      // ignore
    }
    return null;
  }

  private writeSession(session: Session | null): void {
    this.session = session;
    try {
      if (session) this.store.setItem(SESSION_KEY, JSON.stringify(session));
      else this.store.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  }

  current(): Session | null {
    return this.session;
  }

  async signIn(): Promise<void> {
    const verifier = randomString(64);
    const state = randomString(24);
    const challenge = await pkceChallenge(verifier);
    this.store.setItem(PKCE_KEY, JSON.stringify({ verifier, state }));
    this.navigate(buildAuthorizeUrl(this.config, challenge, state));
  }

  private async tokenRequest(body: Record<string, string>): Promise<{ id_token?: string; refresh_token?: string; expires_in?: number } | null> {
    const response = await this.fetchImpl(`https://${this.config.domain}/oauth2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: this.config.clientId, ...body }).toString(),
    });
    if (!response.ok) return null;
    return (await response.json()) as { id_token?: string; refresh_token?: string; expires_in?: number };
  }

  /** Call on the redirect page. Returns the new session or null when the callback is invalid. */
  async handleCallback(search: string): Promise<Session | null> {
    const params = new URLSearchParams(search);
    const code = params.get("code");
    const state = params.get("state");
    let saved: { verifier?: string; state?: string } = {};
    try {
      saved = JSON.parse(this.store.getItem(PKCE_KEY) ?? "{}") as typeof saved;
    } catch {
      saved = {};
    }
    this.store.removeItem(PKCE_KEY);
    if (!code || !state || !saved.verifier || saved.state !== state) return null;
    const tokens = await this.tokenRequest({ grant_type: "authorization_code", code, redirect_uri: this.config.redirectUri, code_verifier: saved.verifier });
    const session = tokens ? sessionFromTokens(tokens) : null;
    this.writeSession(session);
    return session;
  }

  /** Returns a valid ID token, refreshing it when it is about to expire. */
  async getIdToken(now = Date.now()): Promise<string | null> {
    const s = this.session;
    if (!s) return null;
    if (s.expiresAt - now > 60_000) return s.idToken;
    if (!s.refreshToken) {
      this.writeSession(null);
      return null;
    }
    const tokens = await this.tokenRequest({ grant_type: "refresh_token", refresh_token: s.refreshToken });
    const next = tokens ? sessionFromTokens(tokens, s.refreshToken, now) : null;
    this.writeSession(next);
    return next?.idToken ?? null;
  }

  signOut(): void {
    this.writeSession(null);
    this.navigate(buildLogoutUrl(this.config));
  }
}
