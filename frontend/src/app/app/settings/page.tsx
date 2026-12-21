"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  Cloud,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  User,
  XCircle,
} from "lucide-react";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { apiRequest } from "@/lib/api";
import { useDevPilot } from "@/lib/store";
import { isFirebaseConfigured } from "@/lib/firebase";

interface HealthPayload {
  status: string;
  version: string;
  ml_mode: string;
  firebase_configured: boolean;
}

export default function SettingsPage() {
  const {
    geminiKey,
    setGeminiKey,
    githubToken,
    setGithubToken,
    user,
    syncStatus,
    logout,
    modules,
    setModuleData,
  } = useDevPilot();

  const [gemInput, setGemInput] = useState(geminiKey);
  const [ghInput, setGhInput] = useState(githubToken);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const firebaseWebReady = isFirebaseConfigured();

  useEffect(() => {
    setGemInput(geminiKey);
    setGhInput(githubToken);
  }, [geminiKey, githubToken]);

  const checkHealth = async () => {
    setCheckingHealth(true);
    setHealthError(null);
    try {
      const res = await apiRequest<HealthPayload>("/api/v1/health");
      setHealth(res);
    } catch (err) {
      setHealth(null);
      setHealthError(err instanceof Error ? err.message : "Could not reach backend API.");
    } finally {
      setCheckingHealth(false);
    }
  };

  useEffect(() => {
    void checkHealth();
  }, []);

  const handleSaveKeys = (e: React.FormEvent) => {
    e.preventDefault();
    setGeminiKey(gemInput);
    setGithubToken(ghInput);
    setSavedNotice("Credentials saved to browser sessionStorage.");
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleClearKeys = () => {
    setGemInput("");
    setGhInput("");
    setGeminiKey("");
    setGithubToken("");
    setSavedNotice("Cleared browser session credentials.");
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleResetWorkspace = () => {
    (["resume", "github", "interview", "leetcode", "placement"] as const).forEach((key) => {
      setModuleData(key, null);
    });
    setSavedNotice("Cleared in-memory workspace module results.");
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const loadedCount = Object.values(modules).filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-emerald-brand">
            Console Configuration
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink-primary sm:text-3xl">
            Settings &amp; Connections
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
            Manage optional browser-only API keys, cloud synchronization, and live backend
            diagnostics.
          </p>
        </div>
        <StatusBadge tone={geminiKey ? "teal" : "neutral"} dot>
          {geminiKey ? "BYOK Active" : "Deterministic Mode"}
        </StatusBadge>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-control border border-status-strong/30 bg-status-strong-bg px-4 py-2.5 text-xs text-status-strong">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Browser-Only API Credentials */}
        <Panel className="p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-line pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-control bg-emerald-muted text-emerald-brand">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-ink-primary">
                  Browser-Only API Keys (BYOK)
                </h2>
                <p className="text-xs text-ink-subtle">
                  Stored strictly in sessionStorage — never written to server disks or logs
                </p>
              </div>
            </div>
            <ShieldCheck className="h-4 w-4 text-emerald-brand" />
          </div>

          <form onSubmit={handleSaveKeys} className="mt-5 space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="settings-gemini-key"
                  className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-subtle"
                >
                  Google Gemini API Key (Optional)
                </label>
                <StatusBadge tone={geminiKey ? "strong" : "neutral"}>
                  {geminiKey ? "Configured" : "Not set"}
                </StatusBadge>
              </div>
              <input
                id="settings-gemini-key"
                type="password"
                value={gemInput}
                onChange={(e) => setGemInput(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full rounded-control border border-line bg-canvas px-3 py-2.5 font-mono text-xs text-ink-primary placeholder:text-ink-subtle outline-none transition-colors focus:border-emerald-brand"
              />
              <p className="mt-1.5 text-[11px] text-ink-subtle">
                Sent via <code className="font-mono text-ink-muted">X-Gemini-Api-Key</code> header
                for optional LLM bullet rewrites, repo critiques, and interview audio transcription.
              </p>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="settings-github-pat"
                  className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-subtle"
                >
                  GitHub Personal Access Token (Optional)
                </label>
                <StatusBadge tone={githubToken ? "strong" : "neutral"}>
                  {githubToken ? "5,000 req/hr" : "60 req/hr public"}
                </StatusBadge>
              </div>
              <input
                id="settings-github-pat"
                type="password"
                value={ghInput}
                onChange={(e) => setGhInput(e.target.value)}
                placeholder="ghp_..."
                className="w-full rounded-control border border-line bg-canvas px-3 py-2.5 font-mono text-xs text-ink-primary placeholder:text-ink-subtle outline-none transition-colors focus:border-emerald-brand"
              />
              <p className="mt-1.5 text-[11px] text-ink-subtle">
                Sent via <code className="font-mono text-ink-muted">X-GitHub-Token</code> header to
                raise GitHub REST API rate limits during deep repository tree scans.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <Button type="button" variant="ghost" size="sm" onClick={handleClearKeys}>
                Clear Session Keys
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Credentials
              </Button>
            </div>
          </form>
        </Panel>

        {/* Right Column: Account Sync + Backend Health */}
        <div className="space-y-6 lg:col-span-5">
          {/* Account & Cloud Sync */}
          <Panel className="p-6">
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-control bg-blue-muted text-blue-brand">
                  <Cloud className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-semibold text-ink-primary">
                    Account &amp; Cloud Sync
                  </h2>
                  <p className="text-xs text-ink-subtle">Firebase Auth + Firestore persistence</p>
                </div>
              </div>
              <StatusBadge tone={user ? "strong" : firebaseWebReady ? "cobalt" : "neutral"}>
                {user
                  ? syncStatus === "synced"
                    ? "Synced"
                    : syncStatus
                  : firebaseWebReady
                    ? "Ready"
                    : "Guest Mode"}
              </StatusBadge>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              {user ? (
                <>
                  <div className="rounded-control border border-line bg-canvas p-3">
                    <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
                      Signed in as
                    </div>
                    <div className="mt-1 font-medium text-ink-primary">
                      {user.displayName || user.email || "Authenticated User"}
                    </div>
                    {user.email && (
                      <div className="font-mono text-[11px] text-ink-subtle">{user.email}</div>
                    )}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void logout()}
                    className="w-full"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <p className="leading-relaxed text-ink-muted">
                    You are currently working in local session mode. Sign in to sync your module
                    results, sprint milestones, and application pipeline across devices.
                  </p>
                  <Link href="/auth" className="block">
                    <Button variant="secondary" size="sm" className="w-full">
                      <User className="h-3.5 w-3.5" />
                      Open Sign In / Sign Up
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </Panel>

          {/* Backend Diagnostics */}
          <Panel className="p-6" shimmer={checkingHealth}>
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-control bg-elevated text-emerald-brand">
                  <Activity className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-semibold text-ink-primary">
                    Backend Diagnostics
                  </h2>
                  <p className="font-mono text-[10px] text-ink-subtle">GET /api/v1/health</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void checkHealth()}
                disabled={checkingHealth}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              {health ? (
                <div className="divide-y divide-line-subtle rounded-control border border-line bg-canvas px-3.5">
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-ink-subtle">API Status</span>
                    <StatusBadge tone="strong" dot>
                      {health.status}
                    </StatusBadge>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-ink-subtle">Backend Version</span>
                    <span className="font-mono text-ink-primary">{health.version}</span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-ink-subtle">ML Runtime Mode</span>
                    <span className="font-mono text-blue-brand">{health.ml_mode}</span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-ink-subtle">Server Firestore</span>
                    <span className="font-mono text-ink-primary">
                      {health.firebase_configured ? "Configured" : "Offline"}
                    </span>
                  </div>
                </div>
              ) : healthError ? (
                <div className="flex items-start gap-2 rounded-control border border-status-critical/30 bg-status-critical-bg p-3 text-status-critical">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-medium">Backend unreachable</div>
                    <div className="mt-0.5 font-mono text-[11px] opacity-90">{healthError}</div>
                    <div className="mt-2 font-mono text-[10px] text-ink-muted">
                      Run locally:{" "}
                      <code className="text-ice">
                        python -m uvicorn backend.main:app --reload --port 8000
                      </code>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-control border border-line bg-canvas p-3 font-mono text-[11px] text-ink-subtle">
                  Checking backend status...
                </div>
              )}
            </div>
          </Panel>

          {/* Local Workspace Session */}
          <Panel className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-semibold text-ink-primary">
                  Local Session State
                </h2>
                <p className="mt-0.5 font-mono text-[11px] text-ink-subtle">
                  {loadedCount}/5 modules loaded in current tab
                </p>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={handleResetWorkspace}
                disabled={loadedCount === 0}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
