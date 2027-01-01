"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { apiRequest } from "@/lib/api";
import { computeUnifiedErs, type UnifiedErsResult } from "@/lib/ers";

export interface BackendWakeState {
  status: "waking" | "ready" | "error";
  elapsedSec: number;
  showBanner: boolean;
  dismissed: boolean;
  retry: () => void;
  dismiss: () => void;
}

export interface AppModuleState {
  resume: Record<string, unknown> | null;
  github: Record<string, unknown> | null;
  interview: Record<string, unknown> | null;
  leetcode: Record<string, unknown> | null;
  placement: Record<string, unknown> | null;
}

export interface DevPilotStoreValue {
  modules: AppModuleState;
  setModuleData: (module: keyof AppModuleState, data: Record<string, unknown> | null) => void;
  geminiKey: string;
  setGeminiKey: (key: string) => void;
  githubToken: string;
  setGithubToken: (token: string) => void;
  user: User | null;
  authReady: boolean;
  syncStatus: "offline" | "syncing" | "synced" | "error";
  getIdToken: () => Promise<string | null>;
  logout: () => Promise<void>;
  railCollapsed: boolean;
  setRailCollapsed: (v: boolean) => void;
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;
  byokModalOpen: boolean;
  setByokModalOpen: (v: boolean) => void;
  ersSummary: UnifiedErsResult;
  backendWake: BackendWakeState;
}

const GEMINI_STORAGE_KEY = "devpilot_byok_gemini_key";
const GH_STORAGE_KEY = "devpilot_github_pat";
const MODULES_SESSION_KEY = "devpilot_modules_session_v1";
const WAKE_GRACE_MS = 2500;
const WAKE_TIMEOUT_MS = 90000;
const WAKE_RETRY_DELAY_MS = 2500;
const WAKE_READY_FLASH_MS = 3000;

const EMPTY_MODULES: AppModuleState = {
  resume: null,
  github: null,
  interview: null,
  leetcode: null,
  placement: null,
};

const DevPilotContext = createContext<DevPilotStoreValue | null>(null);

function extractNumeric(obj: unknown, ...keys: string[]): number | null {
  let curr: unknown = obj;
  for (const key of keys) {
    if (!curr || typeof curr !== "object") return null;
    curr = (curr as Record<string, unknown>)[key];
  }
  return typeof curr === "number" && Number.isFinite(curr) ? Math.round(curr) : null;
}

/**
 * Normalize legacy Streamlit v3.3 Firestore documents so v4.0 Next.js pages
 * hydrate seamlessly without crashing on older field names (e.g. kw -> keywords, bullets -> enhanced_bullets).
 */
function normalizeHydratedModules(raw: Partial<AppModuleState>): Partial<AppModuleState> {
  const out: Partial<AppModuleState> = { ...raw };

  if (out.resume && typeof out.resume === "object") {
    const r = out.resume as Record<string, unknown>;
    const hasV4Shape = Boolean(r.ats && r.keywords && Array.isArray(r.enhanced_bullets));
    if (!hasV4Shape) {
      const kw = (r.keywords || r.kw || {}) as Record<string, unknown>;
      const ats = (r.ats || {}) as Record<string, unknown>;
      const bullets = Array.isArray(r.enhanced_bullets)
        ? r.enhanced_bullets
        : Array.isArray(r.bullets)
          ? r.bullets
          : [];
      out.resume = {
        ...r,
        filename: typeof r.filename === "string" ? r.filename : "resume.pdf",
        word_count: typeof r.word_count === "number" ? r.word_count : 0,
        sections: (r.sections && typeof r.sections === "object" ? r.sections : {}) as Record<string, string>,
        ats: {
          total: typeof ats.total === "number" ? ats.total : 0,
          breakdown: Array.isArray(ats.breakdown) ? ats.breakdown : [],
          strengths: Array.isArray(ats.strengths) ? ats.strengths : [],
          weaknesses: Array.isArray(ats.weaknesses) ? ats.weaknesses : [],
          ...ats,
        },
        keywords: {
          matched: Array.isArray(kw.matched) ? kw.matched : [],
          missing: Array.isArray(kw.missing) ? kw.missing : [],
          match_rate: typeof kw.match_rate === "number" ? kw.match_rate : null,
          ...kw,
        },
        enhanced_bullets: bullets,
        engine_used: typeof r.engine_used === "string" ? r.engine_used : "Cloud Synced",
        jd_provided: Boolean(r.jd_provided),
      };
    }
  }

  if (out.github && typeof out.github === "object") {
    const g = out.github as Record<string, unknown>;
    const audit = (g.audit || {}) as Record<string, unknown>;
    const data = (g.data || {}) as Record<string, unknown>;
    out.github = {
      ...g,
      audit: {
        total_score: 0,
        grade: "N/A",
        verdict: "",
        dimensions: {},
        red_flags: [],
        green_flags: [],
        action_checklist: [],
        repo_audits: [],
        ...audit,
      },
      data: {
        profile: {},
        language_bytes: {},
        stats: {},
        ...data,
      },
      markdown_report: typeof g.markdown_report === "string" ? g.markdown_report : "",
    };
  }

  if (out.leetcode && typeof out.leetcode === "object") {
    const l = out.leetcode as Record<string, unknown>;
    const audit = (l.audit || {}) as Record<string, unknown>;
    const stats = (l.stats || {}) as Record<string, unknown>;
    out.leetcode = {
      ...l,
      stats: {
        username: "unknown",
        ranking: 0,
        total_solved: 0,
        easy_solved: 0,
        medium_solved: 0,
        hard_solved: 0,
        ...stats,
      },
      audit: {
        total_score: 0,
        grade: "N/A",
        verdict: "",
        dimensions: {},
        radar_data: [],
        strengths: [],
        blind_spots: [],
        ...audit,
      },
      roadmap: Array.isArray(l.roadmap) ? l.roadmap : [],
    };
  }

  return out;
}

export function DevPilotProvider({ children }: { children: React.ReactNode }) {
  const [modules, setModules] = useState<AppModuleState>(EMPTY_MODULES);
  const [geminiKey, setGeminiKeyState] = useState("");
  const [githubToken, setGithubTokenState] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<"offline" | "syncing" | "synced" | "error">("offline");
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [byokModalOpen, setByokModalOpen] = useState(false);

  // Global backend cold-start wake-up ping (starts immediately on any route, persists elapsed across navigation)
  const [wakeStatus, setWakeStatus] = useState<"waking" | "ready" | "error">("waking");
  const [wakeElapsedSec, setWakeElapsedSec] = useState(0);
  const [wakeShowBanner, setWakeShowBanner] = useState(false);
  const [wakeDismissed, setWakeDismissed] = useState(false);
  const [wakeAttempt, setWakeAttempt] = useState(0);
  const wakeShownRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let activeController: AbortController | null = null;
    let retryTimer: number | null = null;
    let hideTimer: number | null = null;
    const startedAt = Date.now();
    const deadline = startedAt + WAKE_TIMEOUT_MS;

    wakeShownRef.current = false;
    setWakeStatus("waking");
    setWakeElapsedSec(0);
    setWakeShowBanner(false);
    setWakeDismissed(false);

    const tickId = window.setInterval(() => {
      if (cancelled) return;
      const elapsedMs = Date.now() - startedAt;
      setWakeElapsedSec(Math.floor(elapsedMs / 1000));
      if (elapsedMs >= WAKE_GRACE_MS && !wakeShownRef.current) {
        wakeShownRef.current = true;
        setWakeShowBanner(true);
      }
    }, 250);

    const ping = async () => {
      if (cancelled) return;
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        window.clearInterval(tickId);
        setWakeStatus("error");
        wakeShownRef.current = true;
        setWakeShowBanner(true);
        return;
      }

      const controller = new AbortController();
      activeController = controller;
      const abortTimer = window.setTimeout(() => controller.abort(), remaining);

      try {
        await apiRequest<{ status: string }>("/api/v1/health", {
          method: "GET",
          signal: controller.signal,
        });
        window.clearTimeout(abortTimer);
        if (cancelled) return;
        window.clearInterval(tickId);
        setWakeElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
        setWakeStatus("ready");
        if (wakeShownRef.current) {
          setWakeShowBanner(true);
          hideTimer = window.setTimeout(() => {
            if (!cancelled) setWakeShowBanner(false);
          }, WAKE_READY_FLASH_MS);
        } else {
          setWakeShowBanner(false);
        }
      } catch {
        window.clearTimeout(abortTimer);
        if (cancelled) return;
        const leftAfterErr = deadline - Date.now();
        if (leftAfterErr > WAKE_RETRY_DELAY_MS + 1000) {
          retryTimer = window.setTimeout(() => {
            void ping();
          }, WAKE_RETRY_DELAY_MS);
        } else {
          window.clearInterval(tickId);
          setWakeStatus("error");
          wakeShownRef.current = true;
          setWakeShowBanner(true);
        }
      }
    };

    void ping();

    return () => {
      cancelled = true;
      activeController?.abort();
      window.clearInterval(tickId);
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
    };
  }, [wakeAttempt]);

  const retryBackendWake = useCallback(() => {
    setWakeAttempt((n) => n + 1);
  }, []);

  const dismissBackendBanner = useCallback(() => {
    setWakeDismissed(true);
  }, []);

  // Restore browser-only BYOK keys + non-demo session module data so reloads don't wipe guest work
  useEffect(() => {
    try {
      const savedGemini = sessionStorage.getItem(GEMINI_STORAGE_KEY) || "";
      const savedGh = sessionStorage.getItem(GH_STORAGE_KEY) || "";
      setGeminiKeyState(savedGemini);
      setGithubTokenState(savedGh);

      const rawModules = sessionStorage.getItem(MODULES_SESSION_KEY);
      if (rawModules) {
        const parsed = JSON.parse(rawModules) as Partial<AppModuleState>;
        if (parsed && typeof parsed === "object") {
          setModules((prev) => ({ ...prev, ...normalizeHydratedModules(parsed) }));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setGeminiKey = useCallback((key: string) => {
    const clean = key.trim();
    setGeminiKeyState(clean);
    try {
      if (clean) sessionStorage.setItem(GEMINI_STORAGE_KEY, clean);
      else sessionStorage.removeItem(GEMINI_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const setGithubToken = useCallback((token: string) => {
    const clean = token.trim();
    setGithubTokenState(clean);
    try {
      if (clean) sessionStorage.setItem(GH_STORAGE_KEY, clean);
      else sessionStorage.removeItem(GH_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  // Firebase Web Auth listener + cloud state hydration
  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (!fbUser) {
        setSyncStatus("offline");
        return;
      }
      try {
        setSyncStatus("syncing");
        const idToken = await fbUser.getIdToken();
        const res = await apiRequest<{ modules: Partial<AppModuleState> }>("/api/v1/user/state", {
          idToken,
        });
        if (res?.modules) {
          setModules((prev) => ({ ...prev, ...normalizeHydratedModules(res.modules) }));
        }
        setSyncStatus("synced");
      } catch {
        setSyncStatus("error");
      }
    });
    return () => unsub();
  }, []);

  const getIdToken = useCallback(async () => {
    if (!user) return null;
    try {
      return await user.getIdToken();
    } catch {
      return null;
    }
  }, [user]);

  const setModuleData = useCallback(
    (mod: keyof AppModuleState, data: Record<string, unknown> | null) => {
      setModules((prev) => {
        const next = { ...prev, [mod]: data };
        // Persist non-demo module results in sessionStorage so a reload doesn't wipe real work.
        try {
          const persistable: AppModuleState = { ...EMPTY_MODULES };
          (Object.keys(next) as Array<keyof AppModuleState>).forEach((k) => {
            const val = next[k];
            if (val && !val._isDemo) {
              persistable[k] = val;
            }
          });
          sessionStorage.setItem(MODULES_SESSION_KEY, JSON.stringify(persistable));
        } catch {
          // ignore quota or privacy-mode storage errors
        }
        return next;
      });
      // Never overwrite real cloud Firestore data with illustrative Demo Mode payloads
      if (user && data && !data._isDemo) {
        void (async () => {
          try {
            setSyncStatus("syncing");
            const idToken = await user.getIdToken();
            await apiRequest(`/api/v1/user/state/${mod}`, {
              method: "PUT",
              body: data,
              idToken,
            });
            setSyncStatus("synced");
          } catch {
            setSyncStatus("error");
          }
        })();
      }
    },
    [user]
  );

  const logout = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (auth) {
      await signOut(auth);
    }
    setUser(null);
    setSyncStatus("offline");
  }, []);

  // Derive live ERS readout for collapsible telemetry rail & top bar (single source of truth, zero fake baselines)
  const ersSummary = useMemo(
    () =>
      computeUnifiedErs({
        resume: extractNumeric(modules.resume, "ats", "total"),
        github: extractNumeric(modules.github, "audit", "total_score"),
        interview: extractNumeric(modules.interview, "session", "total_score"),
        leetcode: extractNumeric(modules.leetcode, "audit", "total_score"),
      }),
    [modules.resume, modules.github, modules.interview, modules.leetcode]
  );

  const backendWake = useMemo<BackendWakeState>(
    () => ({
      status: wakeStatus,
      elapsedSec: wakeElapsedSec,
      showBanner: wakeShowBanner,
      dismissed: wakeDismissed,
      retry: retryBackendWake,
      dismiss: dismissBackendBanner,
    }),
    [wakeStatus, wakeElapsedSec, wakeShowBanner, wakeDismissed, retryBackendWake, dismissBackendBanner]
  );

  const value = useMemo<DevPilotStoreValue>(
    () => ({
      modules,
      setModuleData,
      geminiKey,
      setGeminiKey,
      githubToken,
      setGithubToken,
      user,
      authReady,
      syncStatus,
      getIdToken,
      logout,
      railCollapsed,
      setRailCollapsed,
      commandOpen,
      setCommandOpen,
      byokModalOpen,
      setByokModalOpen,
      ersSummary,
      backendWake,
    }),
    [
      modules,
      setModuleData,
      geminiKey,
      setGeminiKey,
      githubToken,
      setGithubToken,
      user,
      authReady,
      syncStatus,
      getIdToken,
      logout,
      railCollapsed,
      commandOpen,
      byokModalOpen,
      ersSummary,
      backendWake,
    ]
  );

  return <DevPilotContext.Provider value={value}>{children}</DevPilotContext.Provider>;
}

export function useDevPilot(): DevPilotStoreValue {
  const ctx = useContext(DevPilotContext);
  if (!ctx) throw new Error("useDevPilot must be used within DevPilotProvider");
  return ctx;
}
