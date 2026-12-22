"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  Search,
  Star,
  XCircle,
} from "lucide-react";
import { useDevPilot } from "@/lib/store";
import { apiDownloadBlob, apiRequest } from "@/lib/api";
import { MotionSection } from "@/components/motion/MotionSection";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TabsBar } from "@/components/ui/TabsBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { ModuleLoadingSkeleton } from "@/components/ui/Skeleton";
import { EngineCapabilityBanner } from "@/components/ui/EngineCapabilityBanner";
import { DEMO_GITHUB_PAYLOAD } from "@/lib/demoData";
import { RadialGauge } from "@/components/charts/RadialGauge";
import { StageFunnelBar } from "@/components/charts/StageFunnelBar";
import { cn } from "@/lib/cn";

interface EngineeringSignals {
  deep_inspected?: boolean;
  has_tests?: boolean;
  has_ci?: boolean;
  has_container_or_deploy?: boolean;
  has_dependency_manifest?: boolean;
  readme_score?: number;
  commit_count_sampled?: number;
  commit_count_total?: number;
  commit_count_is_exact?: boolean;
  active_days_span?: number;
  is_single_commit_dump?: boolean;
}

interface RepoAudit {
  name: string;
  full_name?: string;
  html_url?: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  has_description: boolean;
  has_license: boolean;
  has_homepage: boolean;
  has_topics: boolean;
  homepage?: string | null;
  health_score: number;
  suggestions: string[];
  updated_at?: string;
  pushed_at?: string;
  deep_inspected?: boolean;
  engineering_signals?: EngineeringSignals;
}

interface GitHubDimension {
  score: number;
  max: number;
  label: string;
}

interface GitHubCritique {
  ai_engine?: string;
  executive_summary?: string;
  elevator_pitch?: string;
  resume_bullets?: Array<{
    repo_name: string;
    language: string;
    bullet_xyz: string;
    recruiter_tip?: string;
  }>;
  capstone_recommendation?: string;
  interview_talking_points?: string[];
}

interface GitHubSavedState {
  data: {
    profile: {
      login?: string;
      name?: string;
      bio?: string;
      blog?: string;
      followers?: number;
      avatar_url?: string;
    };
    language_bytes: Record<string, number>;
    stats: {
      original_repo_count?: number;
      forked_repo_count?: number;
      total_stars?: number;
      total_forks?: number;
    };
    deep_inspection_status?: string;
  };
  audit: {
    total_score: number;
    grade: string;
    verdict: string;
    dimensions: Record<string, GitHubDimension>;
    red_flags: string[];
    green_flags: string[];
    action_checklist: Array<{
      task: string;
      impact?: string;
      effort?: string;
      category?: string;
    }>;
    repo_audits: RepoAudit[];
    deep_inspection_status?: string;
  };
  markdown_report: string;
  critique?: GitHubCritique | null;
}

function safeHref(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return trimmed.startsWith("http://") || trimmed.startsWith("https://") ? trimmed : null;
}

export default function GitHubAnalyzerPage() {
  const { modules, setModuleData, geminiKey, githubToken, setByokModalOpen } = useDevPilot();
  const saved = modules.github as unknown as GitHubSavedState | null;

  const [username, setUsername] = useState(saved?.data?.profile?.login || "");
  const [loading, setLoading] = useState(false);
  const [critiqueLoading, setCritiqueLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"diagnostics" | "repos" | "critique" | "export">(
    "diagnostics"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<"health" | "stars" | "recent">("health");
  const [critiqueEngine, setCritiqueEngine] = useState<"hf" | "gemini">("hf");
  const [openFixes, setOpenFixes] = useState<Record<string, boolean>>({});
  const [copiedMd, setCopiedMd] = useState(false);

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = username.trim();
    if (!clean) {
      setError("Enter a public GitHub username.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        data: GitHubSavedState["data"];
        audit: GitHubSavedState["audit"];
        markdown_report: string;
      }>("/api/v1/github/analyze", {
        method: "POST",
        body: { username: clean, max_deep_repos: 5 },
        githubToken: githubToken || undefined,
      });
      setModuleData("github", {
        ...res,
        critique: null,
      } as unknown as Record<string, unknown>);
      setActiveTab("diagnostics");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze GitHub profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleCritique = async () => {
    if (!saved) return;
    if (critiqueEngine === "gemini" && !geminiKey) {
      setError("Configure your Gemini BYOK key or switch to Deterministic critique.");
      setByokModalOpen(true);
      return;
    }
    setCritiqueLoading(true);
    setError(null);
    try {
      const critique = await apiRequest<GitHubCritique>("/api/v1/github/critique", {
        method: "POST",
        body: {
          profile_data: saved.data,
          audit_data: saved.audit,
          engine: critiqueEngine,
        },
        geminiKey: critiqueEngine === "gemini" ? geminiKey : undefined,
      });
      setModuleData("github", {
        ...saved,
        critique,
      } as unknown as Record<string, unknown>);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate recruiter critique.");
    } finally {
      setCritiqueLoading(false);
    }
  };

  const handleExportPdf = async () => {
    if (!saved) return;
    setExporting(true);
    setError(null);
    try {
      await apiDownloadBlob(
        "/api/v1/github/export/pdf",
        { method: "POST", body: { gh_data: saved.data, audit: saved.audit } },
        `DevPilot_GitHub_${saved.data.profile.login || "report"}.pdf`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF export failed.");
    } finally {
      setExporting(false);
    }
  };

  const filteredRepos = useMemo(() => {
    if (!saved) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? saved.audit.repo_audits.filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q) ||
            r.language.toLowerCase().includes(q)
        )
      : [...saved.audit.repo_audits];

    if (sortMode === "stars") return list.sort((a, b) => b.stars - a.stars);
    if (sortMode === "recent")
      return list.sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || ""));
    return list.sort((a, b) => b.health_score - a.health_score);
  }, [saved, searchQuery, sortMode]);

  const langBars = useMemo(() => {
    if (!saved?.data.language_bytes) return [];
    const entries = Object.entries(saved.data.language_bytes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7);
    const total = entries.reduce((acc, [, v]) => acc + v, 0) || 1;
    const colors = ["#E06D53", "#E4E4E7", "#7DD3FC", "#22C55E", "#F59E0B", "#EF4444", "#71717A"];
    return entries.map(([label, bytes], idx) => ({
      label,
      value: Math.round((bytes / total) * 1000) / 10,
      color: colors[idx % colors.length],
    }));
  }, [saved]);

  const handleCopyMarkdown = async () => {
    if (!saved?.markdown_report) return;
    try {
      await navigator.clipboard.writeText(saved.markdown_report);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1500);
    } catch {
      // ignore
    }
  };

  const deepStatus = saved?.audit.deep_inspection_status || saved?.data.deep_inspection_status;

  return (
    <MotionSection className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-emerald-brand">
            02 · Repository engineering depth
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-[-0.025em] text-ink-primary sm:text-3xl">
            GitHub Profile Analyzer
          </h1>
          <p className="mt-1.5 max-w-[60ch] text-sm text-ink-muted">
            Audits repository hygiene, tests, CI/CD, Docker/manifests, README depth, and exact
            default-branch commit counts via GitHub Link headers.
          </p>
        </div>
        {saved && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleExportPdf()}
            disabled={exporting}
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? "Exporting..." : "Export PDF Audit"}
          </Button>
        )}
      </div>

      {/* Engine Capability & Demo Mode Bar */}
      <EngineCapabilityBanner
        offlineLabel="Deep repo tree scan, Link-header commits & grounded critique"
        geminiUpgradeLabel="richer recruiter critique & tailored talking points"
        isDemoActive={Boolean((saved as (GitHubSavedState & { _isDemo?: boolean }) | null)?._isDemo)}
        onLoadDemo={() => {
          setError(null);
          setModuleData("github", DEMO_GITHUB_PAYLOAD);
        }}
        onExitDemo={() => setModuleData("github", null)}
      />

      {/* Input Strip */}
      <Panel shimmer={loading} className="p-4">
        <form onSubmit={handleAnalyze} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="GitHub username (e.g. UdeepChowdary, tiangolo)"
            className="h-10 flex-1 rounded-control border border-line bg-inset px-3 font-mono text-sm text-ink-primary outline-none focus:border-cobalt"
          />
          <button
            type="button"
            onClick={() => setByokModalOpen(true)}
            className={cn(
              "inline-flex h-10 items-center justify-center gap-1.5 rounded-control border px-3 font-mono text-xs transition-colors",
              githubToken
                ? "border-status-strong/30 bg-status-strong-bg text-status-strong"
                : "border-line bg-inset text-ink-muted hover:border-line-strong hover:text-ink-primary"
            )}
          >
            <KeyRound className="h-3.5 w-3.5" />
            {githubToken ? "PAT Active" : "Optional PAT"}
          </button>
          <Button type="submit" variant="primary" size="lg" disabled={loading}>
            {loading ? "Inspecting Repos..." : "Analyze Profile"}
          </Button>
        </form>

        {error && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-control border border-status-critical/30 bg-status-critical-bg px-3 py-2.5 text-xs text-status-critical">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            {/rate.?limit|429|quota/i.test(error) && (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setByokModalOpen(true)}
                  className="inline-flex items-center gap-1 rounded-control border border-status-critical/40 bg-canvas/70 px-2.5 py-1 font-mono text-[11px] font-medium text-ink-primary transition-colors hover:border-ink-primary"
                >
                  <KeyRound className="h-3 w-3" />
                  Add Optional PAT
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setModuleData("github", DEMO_GITHUB_PAYLOAD);
                  }}
                  className="inline-flex items-center gap-1 rounded-control border border-line bg-surface px-2.5 py-1 font-mono text-[11px] font-medium text-ink-primary transition-colors hover:border-line-strong"
                >
                  Try Demo
                </button>
              </div>
            )}
          </div>
        )}
      </Panel>

      {loading ? (
        <ModuleLoadingSkeleton label="Inspecting GitHub repositories..." variant="list" />
      ) : !saved ? (
        <EmptyState
          title="No GitHub telemetry loaded"
          description="Enter any public GitHub username to inspect top repositories for automated tests, CI workflows, README quality, and iterative commit cadence."
        />
      ) : (
        <div className="space-y-6">
          {/* Row 1: Gauge + Dimensions + Language Bars */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Panel className="flex flex-col items-center justify-between p-5 lg:col-span-4">
              <div className="text-center">
                <div className="font-mono text-sm font-semibold text-ink-primary">
                  @{saved.data.profile.login}
                </div>
                {saved.data.profile.name && (
                  <div className="mt-0.5 text-xs text-ink-muted">{saved.data.profile.name}</div>
                )}
              </div>
              <RadialGauge value={saved.audit.total_score} label="PORTFOLIO / 100" height={190} />
              <div className="flex flex-wrap justify-center gap-1.5">
                <StatusBadge tone="neutral">
                  {saved.data.stats.original_repo_count ?? 0} original
                </StatusBadge>
                <StatusBadge tone="neutral">
                  {saved.data.stats.total_stars ?? 0} stars
                </StatusBadge>
                <StatusBadge tone={deepStatus === "complete" ? "teal" : "warn"}>
                  Scan: {deepStatus || "unknown"}
                </StatusBadge>
              </div>
            </Panel>

            <Panel className="grid grid-cols-1 gap-6 p-5 md:grid-cols-2 lg:col-span-8">
              <div>
                <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                  5-Dimension Audit
                </div>
                <div className="space-y-3">
                  {Object.values(saved.audit.dimensions).map((dim) => {
                    const pct = dim.max > 0 ? Math.round((dim.score / dim.max) * 100) : 0;
                    const bar =
                      pct >= 75 ? "bg-status-strong" : pct >= 50 ? "bg-status-warn" : "bg-status-critical";
                    return (
                      <div key={dim.label}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="truncate text-ink-primary">{dim.label}</span>
                          <span className="font-mono text-ink-muted tabular-nums">
                            {dim.score} / {dim.max}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-line-subtle">
                          <div className={cn("h-full rounded-full", bar)} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-4 border-t border-line-subtle pt-3 text-xs leading-relaxed text-ink-muted">
                  {saved.audit.verdict}
                </p>
                <div className="mt-3 rounded-control border border-line-subtle bg-surface/60 px-3 py-2 text-[11px] leading-relaxed text-ink-subtle">
                  <span className="font-mono uppercase tracking-[0.06em] text-ink-muted">
                    Public Visibility Note ·{" "}
                  </span>
                  This score reflects <span className="text-ink-primary">observable public repos only</span>{" "}
                  ({saved.audit.repo_audits.length} audited). Work inside private company or academic
                  repositories isn&apos;t visible here — a lower public score does not mean weaker
                  engineering impact.
                </div>
              </div>

              <div>
                <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                  Language Share (%)
                </div>
                {langBars.length ? (
                  <StageFunnelBar items={langBars} height={225} />
                ) : (
                  <p className="mt-4 text-xs text-ink-subtle">No language byte data available.</p>
                )}
              </div>
            </Panel>
          </div>

          {/* Tabs */}
          <div className="space-y-4">
            <TabsBar
              layoutPrefix="github-tabs"
              activeId={activeTab}
              onChange={(id) =>
                setActiveTab(id as "diagnostics" | "repos" | "critique" | "export")
              }
              tabs={[
                { id: "diagnostics", label: "Diagnostics & Checklist" },
                {
                  id: "repos",
                  label: "Repository Hygiene",
                  count: saved.audit.repo_audits.length,
                },
                { id: "critique", label: "AI Recruiter Coach" },
                { id: "export", label: "Markdown & Export" },
              ]}
            />

            {activeTab === "diagnostics" && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <Panel className="p-5 lg:col-span-5">
                  <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.08em] text-status-strong">
                    Green Flags ({saved.audit.green_flags.length})
                  </div>
                  <ul className="space-y-1.5 text-xs text-ink-muted">
                    {saved.audit.green_flags.length ? (
                      saved.audit.green_flags.map((f, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-strong" />
                          <span>{f}</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-ink-subtle">No major green flags triggered yet.</li>
                    )}
                  </ul>

                  <div className="mb-3 mt-5 border-t border-line pt-4 font-mono text-[10px] uppercase tracking-[0.08em] text-status-critical">
                    Red Flags ({saved.audit.red_flags.length})
                  </div>
                  <ul className="space-y-1.5 text-xs text-ink-muted">
                    {saved.audit.red_flags.length ? (
                      saved.audit.red_flags.map((f, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-critical" />
                          <span>{f}</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-status-strong">Zero critical portfolio red flags detected.</li>
                    )}
                  </ul>
                </Panel>

                <Panel className="p-5 lg:col-span-7">
                  <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                    Prioritized Engineering Fixes
                  </div>
                  {saved.audit.action_checklist.length ? (
                    <div className="divide-y divide-line-subtle">
                      {saved.audit.action_checklist.map((item, idx) => (
                        <div key={idx} className="flex items-start justify-between gap-3 py-3">
                          <div className="text-xs leading-relaxed text-ink-primary">{item.task}</div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {item.impact && (
                              <StatusBadge tone={item.impact === "High" ? "critical" : "warn"}>
                                {item.impact}
                              </StatusBadge>
                            )}
                            {item.effort && <StatusBadge tone="neutral">{item.effort}</StatusBadge>}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-status-strong">
                      All top checklist items are satisfied.
                    </p>
                  )}
                </Panel>
              </div>
            )}

            {activeTab === "repos" && (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1 sm:max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter by repo name or language..."
                      className="h-9 w-full rounded-control border border-line bg-inset pl-9 pr-3 text-xs text-ink-primary outline-none focus:border-cobalt"
                    />
                  </div>
                  <select
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as "health" | "stars" | "recent")}
                    className="h-9 rounded-control border border-line bg-inset px-3 font-mono text-xs text-ink-primary outline-none focus:border-cobalt"
                  >
                    <option value="health">Sort: Highest Health</option>
                    <option value="stars">Sort: Most Stars</option>
                    <option value="recent">Sort: Recently Updated</option>
                  </select>
                </div>

                <div className="space-y-3">
                  {filteredRepos.map((r) => {
                    const sig = r.engineering_signals || {};
                    const commitTotal = sig.commit_count_total ?? sig.commit_count_sampled ?? 0;
                    const commitExact = sig.commit_count_is_exact ?? true;
                    const commitText = `${commitTotal}${commitExact ? "" : "+"} (${sig.active_days_span ?? 0}d span)`;
                    const repoHref = safeHref(r.html_url);
                    const demoHref = safeHref(r.homepage);
                    const isOpen = Boolean(openFixes[r.name]);

                    return (
                      <Panel key={r.name} className="p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {repoHref ? (
                              <a
                                href={repoHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-display text-sm font-semibold text-cobalt hover:underline"
                              >
                                {r.name}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span className="font-display text-sm font-semibold text-ink-primary">
                                {r.name}
                              </span>
                            )}
                            {demoHref && (
                              <a
                                href={demoHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-mono text-[11px] text-status-strong hover:underline"
                              >
                                Live Demo ↗
                              </a>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge tone="neutral">
                              <Star className="h-3 w-3" /> {r.stars}
                            </StatusBadge>
                            <StatusBadge tone="neutral">{r.language}</StatusBadge>
                            <StatusBadge
                              tone={r.health_score >= 80 ? "strong" : r.health_score >= 55 ? "warn" : "critical"}
                            >
                              Health {r.health_score}/100
                            </StatusBadge>
                          </div>
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-ink-muted">{r.description}</p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          <StatusBadge tone={r.has_description ? "strong" : "critical"}>
                            Desc
                          </StatusBadge>
                          <StatusBadge tone={r.has_homepage ? "strong" : "critical"}>
                            Demo
                          </StatusBadge>
                          <StatusBadge tone={r.has_license ? "strong" : "critical"}>
                            License
                          </StatusBadge>
                          <StatusBadge tone={r.has_topics ? "strong" : "critical"}>
                            Topics
                          </StatusBadge>
                        </div>

                        {r.deep_inspected && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <StatusBadge tone={sig.has_tests ? "strong" : "critical"}>
                              {sig.has_tests ? "Tests" : "No Tests"}
                            </StatusBadge>
                            <StatusBadge tone={sig.has_ci ? "strong" : "critical"}>
                              {sig.has_ci ? "CI/CD" : "No CI"}
                            </StatusBadge>
                            <StatusBadge
                              tone={
                                sig.has_container_or_deploy || sig.has_dependency_manifest
                                  ? "strong"
                                  : "critical"
                              }
                            >
                              {sig.has_container_or_deploy || sig.has_dependency_manifest
                                ? "Docker/Manifest"
                                : "No Manifest"}
                            </StatusBadge>
                            <StatusBadge tone={(sig.readme_score ?? 0) >= 50 ? "strong" : "critical"}>
                              README {sig.readme_score ?? 0}/100
                            </StatusBadge>
                            <StatusBadge tone="teal">Commits: {commitText}</StatusBadge>
                            {sig.is_single_commit_dump && (
                              <StatusBadge tone="critical">Single-Commit Dump</StatusBadge>
                            )}
                          </div>
                        )}

                        {r.suggestions.length > 0 && (
                          <div className="mt-3 border-t border-line-subtle pt-2.5">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenFixes((prev) => ({ ...prev, [r.name]: !prev[r.name] }))
                              }
                              className="flex items-center gap-1 font-mono text-[11px] text-ink-muted hover:text-ink-primary"
                            >
                              {isOpen ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                              Recommended fixes ({r.suggestions.length})
                            </button>
                            {isOpen && (
                              <ul className="mt-2 space-y-1 pl-5 text-xs text-ink-muted list-disc">
                                {r.suggestions.map((s, idx) => (
                                  <li key={idx}>{s}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}
                      </Panel>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "critique" && (
              <div className="space-y-4">
                <Panel shimmer={critiqueLoading} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-1 rounded-control border border-line bg-inset p-1">
                    <button
                      type="button"
                      onClick={() => setCritiqueEngine("hf")}
                      className={cn(
                        "rounded px-2.5 py-1 font-mono text-[11px]",
                        critiqueEngine === "hf"
                          ? "bg-cobalt-muted text-cobalt"
                          : "text-ink-subtle hover:text-ink-primary"
                      )}
                    >
                      Deterministic (Grounded)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCritiqueEngine("gemini")}
                      className={cn(
                        "rounded px-2.5 py-1 font-mono text-[11px]",
                        critiqueEngine === "gemini"
                          ? "bg-teal-muted text-teal"
                          : "text-ink-subtle hover:text-ink-primary"
                      )}
                    >
                      Gemini BYOK {geminiKey ? "●" : ""}
                    </button>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => void handleCritique()}
                    disabled={critiqueLoading}
                  >
                    {critiqueLoading ? "Generating..." : "Generate Recruiter Critique"}
                  </Button>
                </Panel>

                {!saved.critique ? (
                  <EmptyState
                    title="Recruiter critique not generated yet"
                    description="Generates grounded elevator pitch, per-repo resume bullets using each repo's real language and deep inspection signals, and tailored interview questions."
                  />
                ) : (
                  <div className="space-y-4">
                    <Panel className="p-5">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                          Executive Summary
                        </span>
                        <StatusBadge tone="teal">{saved.critique.ai_engine || "Grounded"}</StatusBadge>
                      </div>
                      <p className="text-sm leading-relaxed text-ink-primary">
                        {saved.critique.executive_summary}
                      </p>
                      <div className="mt-4 border-t border-line pt-4">
                        <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-cobalt">
                          30-Second Elevator Pitch
                        </div>
                        <p className="text-xs leading-relaxed text-ink-muted">
                          {saved.critique.elevator_pitch}
                        </p>
                      </div>
                    </Panel>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                      <Panel className="p-5 lg:col-span-7">
                        <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                          Grounded Repo Resume Bullets
                        </div>
                        <div className="space-y-3">
                          {(saved.critique.resume_bullets || []).map((b, i) => (
                            <div key={i} className="rounded-control border border-line bg-inset p-3.5">
                              <div className="mb-1.5 flex items-center justify-between gap-2">
                                <span className="font-mono text-xs font-semibold text-ink-primary">
                                  {b.repo_name}
                                </span>
                                <StatusBadge tone="cobalt">{b.language}</StatusBadge>
                              </div>
                              <p className="text-xs leading-relaxed text-ink-primary">
                                {b.bullet_xyz}
                              </p>
                              {b.recruiter_tip && (
                                <p className="mt-2 text-[11px] text-ink-subtle">
                                  Tip: {b.recruiter_tip}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </Panel>

                      <Panel className="p-5 lg:col-span-5">
                        <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                          Interview Questions From Your Repos
                        </div>
                        <ul className="space-y-2.5 text-xs leading-relaxed text-ink-muted">
                          {(saved.critique.interview_talking_points || []).map((tp, i) => (
                            <li
                              key={i}
                              className="rounded-control border border-line-subtle bg-inset p-3 text-ink-primary"
                            >
                              {tp}
                            </li>
                          ))}
                        </ul>
                        {saved.critique.capstone_recommendation && (
                          <div className="mt-4 border-t border-line pt-4">
                            <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.08em] text-teal">
                              Recommended Next Build
                            </div>
                            <p className="text-xs leading-relaxed text-ink-muted">
                              {saved.critique.capstone_recommendation}
                            </p>
                          </div>
                        )}
                      </Panel>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "export" && (
              <Panel className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                    Markdown Report Preview
                  </span>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={() => void handleCopyMarkdown()}>
                      {copiedMd ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-status-strong" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy Markdown
                        </>
                      )}
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void handleExportPdf()}
                      disabled={exporting}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download PDF
                    </Button>
                  </div>
                </div>
                <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-control border border-line bg-inset p-4 font-mono text-xs leading-relaxed text-ink-muted">
                  {saved.markdown_report}
                </pre>
              </Panel>
            )}
          </div>
        </div>
      )}
    </MotionSection>
  );
}
