"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { PRODUCT_MAP } from "@/data/products";
import {
  buildSampleRecentRecommendations,
  SAMPLE_FIT_MEMORY,
  SAMPLE_RECENT_RECOMMENDATIONS,
  SAMPLE_SAVED_PRODUCTS,
  type RecentRecommendation,
} from "@/data/demo";
import { DEMO_PROFILE, loadProfileFromStorage, type FitProfileInput } from "@/lib/profile";
import type { FitFeedbackValues, FitMemoryEntry, FitProfile } from "@/lib/types";

export type WorkspaceMode = "personal" | "demo";

interface Workspace {
  profile: FitProfile | null;
  savedProductIds: string[];
  fitMemory: FitMemoryEntry[];
  recentRecommendations: RecentRecommendation[];
}

const STORAGE_KEYS = {
  personal: "fitverse:v1:personal",
  demo: "fitverse:v1:demo",
  mode: "fitverse:v1:mode",
} as const;

function emptyWorkspace(): Workspace {
  return { profile: null, savedProductIds: [], fitMemory: [], recentRecommendations: [] };
}

export function createDemoWorkspace(): Workspace {
  return {
    profile: { ...DEMO_PROFILE },
    savedProductIds: [...SAMPLE_SAVED_PRODUCTS],
    fitMemory: SAMPLE_FIT_MEMORY.map((entry) => ({ ...entry, feedback: { ...entry.feedback } })),
    recentRecommendations: SAMPLE_RECENT_RECOMMENDATIONS.map((entry) => ({ ...entry })),
  };
}

function freshDemoWorkspace(): Workspace {
  return {
    profile: { ...DEMO_PROFILE },
    savedProductIds: [...SAMPLE_SAVED_PRODUCTS],
    fitMemory: SAMPLE_FIT_MEMORY.map((entry) => ({ ...entry, feedback: { ...entry.feedback } })),
    recentRecommendations: buildSampleRecentRecommendations(),
  };
}

function isRecentRecommendation(value: unknown): value is RecentRecommendation {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<RecentRecommendation>;
  return typeof candidate.productId === "string" && typeof candidate.recommendedSize === "string";
}

function loadWorkspace(raw: string | null, fallback: Workspace): Workspace {
  if (!raw) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fallback;
    const candidate = parsed as Partial<Workspace>;
    return {
      profile: loadProfileFromStorage(candidate.profile),
      savedProductIds: Array.isArray(candidate.savedProductIds)
        ? candidate.savedProductIds.filter((id): id is string => typeof id === "string" && Boolean(PRODUCT_MAP[id]))
        : [],
      fitMemory: Array.isArray(candidate.fitMemory)
        ? candidate.fitMemory.filter(
            (entry): entry is FitMemoryEntry =>
              Boolean(entry) &&
              typeof entry === "object" &&
              typeof (entry as FitMemoryEntry).id === "string" &&
              typeof (entry as FitMemoryEntry).productId === "string" &&
              typeof (entry as FitMemoryEntry).feedback === "object",
          )
        : [],
      recentRecommendations: Array.isArray(candidate.recentRecommendations)
        ? candidate.recentRecommendations.filter(isRecentRecommendation)
        : [],
    };
  } catch {
    return fallback;
  }
}

interface FitverseContextValue {
  hydrated: boolean;
  mode: WorkspaceMode;
  isDemo: boolean;
  workspace: Workspace;
  activeProfile: FitProfile | null;
  saveProfile: (input: FitProfileInput) => void;
  enterDemo: () => void;
  exitDemo: () => void;
  resetDemo: () => void;
  isSaved: (productId: string) => boolean;
  toggleSaved: (productId: string) => void;
  addFeedback: (input: {
    productId: string;
    purchasedSize?: string;
    feedback: FitFeedbackValues;
  }) => void;
  updateFeedback: (entryId: string, feedback: FitFeedbackValues) => void;
  deleteFeedback: (entryId: string) => void;
  recordRecommendation: (entry: Omit<RecentRecommendation, "createdAt">) => void;
  clearRecentRecommendations: () => void;
  exportData: () => void;
  deleteAllData: () => void;
}

const FitverseContext = createContext<FitverseContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

export function FitverseProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [mode, setMode] = useState<WorkspaceMode>("personal");
  const [personal, setPersonal] = useState<Workspace>(emptyWorkspace);
  const [demo, setDemo] = useState<Workspace>(createDemoWorkspace);

  useEffect(() => {
    try {
      const storedMode = window.localStorage.getItem(STORAGE_KEYS.mode);
      setMode(storedMode === "demo" ? "demo" : "personal");
      setPersonal(loadWorkspace(window.localStorage.getItem(STORAGE_KEYS.personal), emptyWorkspace()));
      setDemo(loadWorkspace(window.localStorage.getItem(STORAGE_KEYS.demo), createDemoWorkspace()));
    } catch {
      // Storage can be blocked in strict privacy modes. The app still works in memory.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.personal, JSON.stringify(personal));
      window.localStorage.setItem(STORAGE_KEYS.demo, JSON.stringify(demo));
      window.localStorage.setItem(STORAGE_KEYS.mode, mode);
    } catch {
      // Ignore quota and privacy-mode errors.
    }
  }, [hydrated, personal, demo, mode]);

  const workspace = mode === "demo" ? demo : personal;
  const activeProfile = workspace.profile;

  const updateActiveWorkspace = useCallback(
    (updater: (current: Workspace) => Workspace, targetMode: WorkspaceMode = mode) => {
      if (targetMode === "demo") setDemo(updater);
      else setPersonal(updater);
    },
    [mode],
  );

  const saveProfile = useCallback((input: FitProfileInput) => {
    const now = new Date().toISOString();
    setPersonal((current) => ({
      ...current,
      profile: {
        id: current.profile?.id ?? makeId("profile"),
        heightCm: Math.round(input.heightCm * 10) / 10,
        weightKg: Math.round(input.weightKg * 10) / 10,
        chestCm: input.chestCm !== undefined ? Math.round(input.chestCm * 10) / 10 : undefined,
        waistCm: input.waistCm !== undefined ? Math.round(input.waistCm * 10) / 10 : undefined,
        hipCm: input.hipCm !== undefined ? Math.round(input.hipCm * 10) / 10 : undefined,
        shoulderCm: input.shoulderCm !== undefined ? Math.round(input.shoulderCm * 10) / 10 : undefined,
        inseamCm: input.inseamCm !== undefined ? Math.round(input.inseamCm * 10) / 10 : undefined,
        fitPreference: input.fitPreference,
        categoryFocus: input.categoryFocus,
        updatedAt: now,
        isSample: false,
      },
    }));
    setMode("personal");
  }, []);

  const enterDemo = useCallback(() => {
    setMode("demo");
  }, []);

  const exitDemo = useCallback(() => {
    setMode("personal");
  }, []);

  const resetDemo = useCallback(() => {
    setDemo(freshDemoWorkspace());
    setMode("demo");
  }, []);

  const isSaved = useCallback(
    (productId: string) => workspace.savedProductIds.includes(productId),
    [workspace.savedProductIds],
  );

  const toggleSaved = useCallback(
    (productId: string) => {
      if (!PRODUCT_MAP[productId]) return;
      updateActiveWorkspace((current) => {
        const exists = current.savedProductIds.includes(productId);
        return {
          ...current,
          savedProductIds: exists
            ? current.savedProductIds.filter((id) => id !== productId)
            : [productId, ...current.savedProductIds],
        };
      });
    },
    [updateActiveWorkspace],
  );

  const addFeedback = useCallback(
    (input: { productId: string; purchasedSize?: string; feedback: FitFeedbackValues }) => {
      const product = PRODUCT_MAP[input.productId];
      if (!product) return;
      const now = new Date().toISOString();
      const entry: FitMemoryEntry = {
        id: makeId("feedback"),
        productId: product.id,
        productName: product.name,
        brandId: product.brandId,
        category: product.category,
        fitType: product.fitType,
        purchasedSize: input.purchasedSize,
        feedback: { ...input.feedback },
        createdAt: now,
        updatedAt: now,
        isSample: mode === "demo" ? true : undefined,
      };
      updateActiveWorkspace((current) => ({
        ...current,
        fitMemory: [entry, ...current.fitMemory],
      }));
    },
    [mode, updateActiveWorkspace],
  );

  const updateFeedback = useCallback(
    (entryId: string, feedback: FitFeedbackValues) => {
      updateActiveWorkspace((current) => ({
        ...current,
        fitMemory: current.fitMemory.map((entry) =>
          entry.id === entryId
            ? { ...entry, feedback: { ...feedback }, updatedAt: new Date().toISOString() }
            : entry,
        ),
      }));
    },
    [updateActiveWorkspace],
  );

  const deleteFeedback = useCallback(
    (entryId: string) => {
      updateActiveWorkspace((current) => ({
        ...current,
        fitMemory: current.fitMemory.filter((entry) => entry.id !== entryId),
      }));
    },
    [updateActiveWorkspace],
  );

  const recordRecommendation = useCallback(
    (entry: Omit<RecentRecommendation, "createdAt">) => {
      if (!PRODUCT_MAP[entry.productId]) return;
      updateActiveWorkspace((current) => {
        const existing = current.recentRecommendations.find((item) => item.productId === entry.productId);
        if (
          existing &&
          existing.recommendedSize === entry.recommendedSize &&
          existing.alternativeSize === entry.alternativeSize &&
          existing.confidence === entry.confidence
        ) {
          return current;
        }
        const next: RecentRecommendation = { ...entry, createdAt: new Date().toISOString() };
        return {
          ...current,
          recentRecommendations: [next, ...current.recentRecommendations.filter((item) => item.productId !== entry.productId)].slice(0, 8),
        };
      });
    },
    [updateActiveWorkspace],
  );

  const clearRecentRecommendations = useCallback(() => {
    updateActiveWorkspace((current) => ({ ...current, recentRecommendations: [] }));
  }, [updateActiveWorkspace]);

  const exportData = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      workspace: mode === "demo" ? "sample demo workspace" : "personal workspace",
      note: "FITVERSE local data export. This file contains sensitive body measurements. Store it privately.",
      data: workspace,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `fitverse-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }, [mode, workspace]);

  const deleteAllData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.personal);
      window.localStorage.removeItem(STORAGE_KEYS.demo);
      window.localStorage.removeItem(STORAGE_KEYS.mode);
    } catch {
      // Ignore storage access errors.
    }
    setPersonal(emptyWorkspace());
    setDemo(createDemoWorkspace());
    setMode("personal");
  }, []);

  const value = useMemo<FitverseContextValue>(
    () => ({
      hydrated,
      mode,
      isDemo: mode === "demo",
      workspace,
      activeProfile,
      saveProfile,
      enterDemo,
      exitDemo,
      resetDemo,
      isSaved,
      toggleSaved,
      addFeedback,
      updateFeedback,
      deleteFeedback,
      recordRecommendation,
      clearRecentRecommendations,
      exportData,
      deleteAllData,
    }),
    [
      hydrated,
      mode,
      workspace,
      activeProfile,
      saveProfile,
      enterDemo,
      exitDemo,
      resetDemo,
      isSaved,
      toggleSaved,
      addFeedback,
      updateFeedback,
      deleteFeedback,
      recordRecommendation,
      clearRecentRecommendations,
      exportData,
      deleteAllData,
    ],
  );

  return <FitverseContext.Provider value={value}>{children}</FitverseContext.Provider>;
}

export function useFitverse(): FitverseContextValue {
  const context = useContext(FitverseContext);
  if (!context) throw new Error("useFitverse must be used inside FitverseProvider");
  return context;
}
