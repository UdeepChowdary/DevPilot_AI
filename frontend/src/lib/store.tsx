"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";
import { apiRequest } from "@/lib/api";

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
  ersSummary: {
    score: number | null;
    grade: string | null;
    sprintLabel: string;
    nextAction: string;
    testedCount: number;
  };
}

const GEMINI_STORAGE_KEY = "devpilot_byok_gemini_key";
const GH_STORAGE_KEY = "devpilot_github_pat";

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

  // Restore browser-only BYOK keys (never sent anywhere except explicit API headers)
  useEffect(() => {
    try {
      const savedGemini = sessionStorage.getItem(GEMINI_STORAGE_KEY) || "";
      const savedGh = sessionStorage.getItem(GH_STORAGE_KEY) || "";
      setGeminiKeyState(savedGemini);
      setGithubTokenState(savedGh);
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
      setModules((prev) => ({ ...prev, [mod]: data }));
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

  // Derive live ERS readout for collapsible telemetry rail (strictly real scores)
  const ersSummary = useMemo(() => {
    const placementReadiness = (modules.placement as Record<string, unknown> | null)?.readiness as
      | Record<string, unknown>
      | undefined;
    const explicitScore = extractNumeric(placementReadiness, "composite_score");
    const explicitGrade =
      typeof placementReadiness?.grade === "string" ? placementReadiness.grade : null;

    const resumeScore = extractNumeric(modules.resume, "ats", "total");
    const githubScore = extractNumeric(modules.github, "audit", "total_score");
    const interviewScore = extractNumeric(modules.interview, "session", "total_score");
    const leetcodeScore = extractNumeric(modules.leetcode, "audit", "total_score");

    const scores = [
      { label: "Resume", val: resumeScore },
      { label: "GitHub", val: githubScore },
      { label: "Interview", val: interviewScore },
      { label: "LeetCode", val: leetcodeScore },
    ];
    const tested = scores.filter((s) => s.val !== null);
    const testedCount = tested.length;

    const score =
      explicitScore !== null
        ? explicitScore
        : testedCount > 0
          ? Math.round(tested.reduce((acc, s) => acc + (s.val || 0), 0) / testedCount)
          : null;

    const lowest = tested.length
      ? [...tested].sort((a, b) => (a.val || 0) - (b.val || 0))[0]
      : null;
    const firstUntested = scores.find((s) => s.val === null);

    return {
      score,
      grade: explicitGrade,
      sprintLabel: testedCount === 4 ? "ALL PILLARS LIVE" : `${testedCount}/4 DIAGNOSTICS`,
      nextAction: firstUntested
        ? `Run ${firstUntested.label} scan`
        : lowest
          ? `Lift ${lowest.label} (${lowest.val})`
          : "Run first diagnostic",
      testedCount,
    };
  }, [modules]);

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
    ]
  );

  return <DevPilotContext.Provider value={value}>{children}</DevPilotContext.Provider>;
}

export function useDevPilot(): DevPilotStoreValue {
  const ctx = useContext(DevPilotContext);
  if (!ctx) throw new Error("useDevPilot must be used within DevPilotProvider");
  return ctx;
}
