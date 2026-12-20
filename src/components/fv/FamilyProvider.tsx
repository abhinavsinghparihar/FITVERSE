"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PRODUCT_MAP, SHOE_MAP } from "@/data/universal/catalog";
import { buildDemoState } from "@/data/universal/demo";
import {
  ApiGatewayAdapter,
  LocalStorageAdapter,
  MockCloudAdapter,
  resolveBackendConfig,
  type BackendConfig,
  type StorageAdapter,
} from "@/lib/universal/adapter";
import { CognitoAuth } from "@/lib/universal/auth";
import * as store from "@/lib/universal/store";
import type { ComparisonEntry, FamilyState, FeedbackMap, GrowthRecord, Member, MemberData, RecentRecommendation } from "@/lib/universal/types";

export type WorkspaceMode = "personal" | "demo";

const KEYS = { personal: "fitverse:v2:personal", demo: "fitverse:v2:demo", mode: "fitverse:v2:mode" } as const;

const isKnownId = (id: string) => Boolean(PRODUCT_MAP[id] || SHOE_MAP[id]);

interface AuthInfo {
  configured: boolean;
  signedIn: boolean;
  email?: string;
  signIn: () => void;
  signOut: () => void;
  syncing: boolean;
  syncError: string | null;
}

interface FamilyContextValue {
  hydrated: boolean;
  mode: WorkspaceMode;
  isDemo: boolean;
  state: FamilyState;
  members: Member[];
  active: Member | null;
  activeData: MemberData;
  backend: BackendConfig;
  auth: AuthInfo;
  setActive: (id: string) => void;
  addMember: (input: store.MemberInput) => string | null;
  updateMember: (id: string, patch: Partial<store.MemberInput>) => void;
  deleteMember: (id: string) => void;
  isSaved: (itemId: string) => boolean;
  toggleSaved: (itemId: string) => void;
  addFeedback: (input: store.FeedbackInput) => void;
  updateFeedback: (entryId: string, feedback: FeedbackMap, purchasedSize?: string) => void;
  deleteFeedback: (entryId: string) => void;
  recordRecent: (rec: Omit<RecentRecommendation, "createdAt">) => void;
  recordComparison: (entry: Omit<ComparisonEntry, "id" | "createdAt">) => void;
  clearRecents: () => void;
  addGrowth: (record: Omit<GrowthRecord, "id">) => void;
  deleteGrowth: (id: string) => void;
  applyGrowth: (id: string) => void;
  enterDemo: (memberId?: string) => void;
  exitDemo: () => void;
  resetDemo: () => void;
  exportData: (memberId?: string) => void;
  deleteAllData: () => void;
}

const FamilyContext = createContext<FamilyContextValue | null>(null);

function readEnv(): Record<string, string | undefined> {
  // Next.js only inlines literal process.env.NEXT_PUBLIC_* references.
  return {
    NEXT_PUBLIC_FITVERSE_BACKEND: process.env.NEXT_PUBLIC_FITVERSE_BACKEND,
    NEXT_PUBLIC_FITVERSE_API_URL: process.env.NEXT_PUBLIC_FITVERSE_API_URL,
    NEXT_PUBLIC_COGNITO_DOMAIN: process.env.NEXT_PUBLIC_COGNITO_DOMAIN,
    NEXT_PUBLIC_COGNITO_CLIENT_ID: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID,
    NEXT_PUBLIC_COGNITO_REDIRECT_URI: process.env.NEXT_PUBLIC_COGNITO_REDIRECT_URI,
    NEXT_PUBLIC_COGNITO_LOGOUT_URI: process.env.NEXT_PUBLIC_COGNITO_LOGOUT_URI,
  };
}

export function FamilyProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [mode, setMode] = useState<WorkspaceMode>("personal");
  const [personal, setPersonal] = useState<FamilyState>(store.emptyState);
  const [demo, setDemo] = useState<FamilyState>(buildDemoState);
  const [backend, setBackend] = useState<BackendConfig>({ mode: "local" });
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState<string | undefined>(undefined);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const localAdapter = useRef<LocalStorageAdapter | null>(null);
  const demoAdapter = useRef<LocalStorageAdapter | null>(null);
  const cloudAdapter = useRef<StorageAdapter | null>(null);
  const cognito = useRef<CognitoAuth | null>(null);
  const cloudReady = useRef(false);

  /* ---- hydrate ---- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const config = resolveBackendConfig(readEnv(), window.location.origin);
      setBackend(config);
      localAdapter.current = new LocalStorageAdapter(window.localStorage, KEYS.personal, isKnownId);
      demoAdapter.current = new LocalStorageAdapter(window.localStorage, KEYS.demo, isKnownId);
      let storedMode: string | null = null;
      try {
        storedMode = window.localStorage.getItem(KEYS.mode);
      } catch {
        storedMode = null;
      }
      const [p, d] = await Promise.all([localAdapter.current.load(), demoAdapter.current.load()]);
      if (cancelled) return;
      if (p) setPersonal(p);
      if (d && d.members.length > 0) setDemo(d);
      setMode(storedMode === "demo" ? "demo" : "personal");

      if (config.mode === "aws" && config.cognito && config.apiUrl) {
        const auth = new CognitoAuth(config.cognito, window.sessionStorage);
        cognito.current = auth;
        cloudAdapter.current = new ApiGatewayAdapter(config.apiUrl, () => auth.getIdToken());
        const session = auth.current();
        if (session) {
          setSignedIn(true);
          setEmail(session.email);
        }
      } else if (config.mode === "mock-aws") {
        cloudAdapter.current = new MockCloudAdapter("mock-user");
        setSignedIn(true);
        setEmail("mock-user@fitverse.local");
      }
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /* ---- first sync after sign-in: the cloud copy wins when it has profiles ---- */
  useEffect(() => {
    if (!hydrated || !signedIn || !cloudAdapter.current) return;
    let cancelled = false;
    (async () => {
      setSyncing(true);
      try {
        const remote = await cloudAdapter.current!.load();
        if (cancelled) return;
        if (remote && remote.members.length > 0) setPersonal(sanitizeRemote(remote));
        cloudReady.current = true;
        setSyncError(null);
      } catch (error) {
        cloudReady.current = false;
        setSyncError(error instanceof Error ? error.message : "Could not reach the cloud backend.");
      } finally {
        if (!cancelled) setSyncing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, signedIn]);

  /* ---- persist ---- */
  useEffect(() => {
    if (!hydrated) return;
    void localAdapter.current?.save(personal);
    void demoAdapter.current?.save(demo);
    try {
      window.localStorage.setItem(KEYS.mode, mode);
    } catch {
      // ignore
    }
  }, [hydrated, personal, demo, mode]);

  useEffect(() => {
    if (!hydrated || !signedIn || !cloudReady.current || !cloudAdapter.current) return;
    const timer = window.setTimeout(() => {
      cloudAdapter.current
        ?.save(personal)
        .then(() => setSyncError(null))
        .catch((error: unknown) => setSyncError(error instanceof Error ? error.message : "Cloud save failed."));
    }, 800);
    return () => window.clearTimeout(timer);
  }, [hydrated, signedIn, personal, syncing]);

  const state = mode === "demo" ? demo : personal;
  const apply = useCallback(
    (fn: (s: FamilyState) => FamilyState) => {
      if (mode === "demo") setDemo(fn);
      else setPersonal(fn);
    },
    [mode],
  );

  const active = useMemo(() => store.activeMember(state), [state]);
  const activeData = useMemo(() => (active ? store.dataFor(state, active.id) : store.emptyMemberData()), [state, active]);

  const addMember = useCallback(
    (input: store.MemberInput) => {
      let createdId: string | null = null;
      const result = store.addMember(mode === "demo" ? demo : personal, { ...input, isDemo: mode === "demo" ? true : undefined });
      createdId = result.id;
      if (result.id) {
        const withActive = store.setActiveMember(result.state, result.id);
        if (mode === "demo") setDemo(withActive);
        else setPersonal(withActive);
      }
      return createdId;
    },
    [mode, demo, personal],
  );

  const value = useMemo<FamilyContextValue>(
    () => ({
      hydrated,
      mode,
      isDemo: mode === "demo",
      state,
      members: state.members,
      active,
      activeData,
      backend,
      auth: {
        configured: backend.mode === "aws",
        signedIn,
        email,
        signIn: () => void cognito.current?.signIn(),
        signOut: () => {
          cognito.current?.signOut();
          setSignedIn(false);
        },
        syncing,
        syncError,
      },
      setActive: (id) => apply((s) => store.setActiveMember(s, id)),
      addMember,
      updateMember: (id, patch) => apply((s) => store.updateMember(s, id, patch)),
      deleteMember: (id) => apply((s) => store.deleteMember(s, id)),
      isSaved: (itemId) => activeData.saved.includes(itemId),
      toggleSaved: (itemId) => active && apply((s) => store.toggleSaved(s, active.id, itemId)),
      addFeedback: (input) => active && apply((s) => store.addFeedback(s, active.id, { ...input, isSample: mode === "demo" ? true : input.isSample })),
      updateFeedback: (entryId, feedback, size) => active && apply((s) => store.updateFeedback(s, active.id, entryId, feedback, size)),
      deleteFeedback: (entryId) => active && apply((s) => store.deleteFeedback(s, active.id, entryId)),
      recordRecent: (rec) => active && apply((s) => store.recordRecent(s, active.id, rec)),
      recordComparison: (entry) => active && apply((s) => store.recordComparison(s, active.id, entry)),
      clearRecents: () => active && apply((s) => store.clearRecents(s, active.id)),
      addGrowth: (record) => active && apply((s) => store.addGrowth(s, active.id, mode === "demo" ? { ...record, isSample: true } : record)),
      deleteGrowth: (id) => active && apply((s) => store.deleteGrowth(s, active.id, id)),
      applyGrowth: (id) => active && apply((s) => store.applyGrowthToPassport(s, active.id, id)),
      enterDemo: (memberId) => {
        setMode("demo");
        if (memberId) setDemo((s) => store.setActiveMember(s, memberId));
      },
      exitDemo: () => setMode("personal"),
      resetDemo: () => {
        setDemo(buildDemoState());
        setMode("demo");
      },
      exportData: (memberId) => {
        const payload = store.exportState(state, memberId);
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `fitverse-passport-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      },
      deleteAllData: () => {
        void localAdapter.current?.deleteAll();
        void demoAdapter.current?.deleteAll();
        if (signedIn) void cloudAdapter.current?.deleteAll().catch(() => setSyncError("Could not delete the cloud copy. Try again."));
        setPersonal(store.emptyState());
        setDemo(buildDemoState());
        setMode("personal");
      },
    }),
    [hydrated, mode, state, active, activeData, backend, signedIn, email, syncing, syncError, apply, addMember],
  );

  return <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>;
}

function sanitizeRemote(remote: FamilyState): FamilyState {
  return store.sanitizeState(remote, isKnownId);
}

export function useFamily(): FamilyContextValue {
  const ctx = useContext(FamilyContext);
  if (!ctx) throw new Error("useFamily must be used inside FamilyProvider");
  return ctx;
}
