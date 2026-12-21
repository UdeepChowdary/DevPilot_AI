"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  Terminal,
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
import { DEMO_LEETCODE_PAYLOAD } from "@/lib/demoData";
import { RadialGauge } from "@/components/charts/RadialGauge";
import { RadarDiagnostic } from "@/components/charts/RadarDiagnostic";
import { cn } from "@/lib/cn";

interface LeetCodeStats {
  username: string;
  ranking: number;
  is_self_reported?: boolean;
  total_solved: number;
  easy_solved: number;
  medium_solved: number;
  hard_solved: number;
  submissions_last_30d?: number;
  primary_lang_used?: string;
  contest?: {
    rating?: number;
    attended_contests?: number;
    top_percentage?: number;
  };
  raw_tag_counts?: Record<string, number>;
}

interface LeetCodeAudit {
  total_score: number;
  grade: string;
  verdict: string;
  dimensions: Record<string, { score: number; max: number; label: string }>;
  radar_data: Array<{ pillar: string; count: number; pct: number }>;
  strengths: string[];
  blind_spots: string[];
  sub_pattern_coverage?: Record<string, { solved: number; status: string }>;
}

interface RoadmapProblem {
  name: string;
  difficulty: string;
  pillar: string;
  sub_pattern?: string;
  priority_reason?: string;
  url?: string;
}

interface ComplexityResult {
  time_complexity: string;
  space_complexity: string;
  detected_pattern: string;
  optimization_tip: string;
  is_optimal: boolean;
  anti_patterns?: string[];
  analysis_method?: string;
}

interface LeetCodeSavedState {
  stats: LeetCodeStats;
  audit: LeetCodeAudit;
  roadmap: RoadmapProblem[];
}

const TRACK_OPTIONS = [
  "FAANG / Big Tech 75",
  "FinTech & Low-Latency",
  "Placement Sprint (Foundations)",
];

const SHORT_PILLAR_LABEL: Record<string, string> = {
  "Arrays & Hashing": "Arrays",
  "Two Pointers & Sliding Window": "2-Ptr / Win",
  "Binary Search & Divide/Conquer": "Binary Search",
  "Trees & Binary Search Trees": "Trees / BST",
  "Graphs, BFS & DFS": "Graphs",
  "Dynamic Programming & Recursion": "DP",
  "Heaps & Priority Queues": "Heaps",
  "Backtracking & Greedy": "Greedy / BT",
};

const DEFAULT_SAMPLE_CODE = `def binary_search(nums, target):
    left, right = 0, len(nums) - 1
    while left <= right:
        mid = (left + right) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`;

export default function LeetCodeCoachPage() {
  const { modules, setModuleData, geminiKey, setByokModalOpen } = useDevPilot();
  const saved = modules.leetcode as unknown as LeetCodeSavedState | null;

  const [username, setUsername] = useState(
    saved?.stats?.is_self_reported ? "" : saved?.stats?.username || ""
  );
  const [track, setTrack] = useState(TRACK_OPTIONS[0]);
  const [manualOpen, setManualOpen] = useState(false);
  const [mEasy, setMEasy] = useState(40);
  const [mMed, setMMed] = useState(50);
  const [mHard, setMHard] = useState(5);

  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"diagnostics" | "roadmap" | "ast" | "export">(
    "diagnostics"
  );

  // AST Complexity Lab state
  const [codeSnippet, setCodeSnippet] = useState(DEFAULT_SAMPLE_CODE);
  const [astEngine, setAstEngine] = useState<"offline" | "gemini">("offline");
  const [astLoading, setAstLoading] = useState(false);
  const [astResult, setAstResult] = useState<ComplexityResult | null>(null);

  const handleFetchLive = async (e?: React.FormEvent, overrideTrack?: string) => {
    e?.preventDefault();
    const targetTrack = overrideTrack || track;
    const clean = username.trim();
    if (!clean) {
      setError("Enter a public LeetCode username or use Self-Reported Offline Mode.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<LeetCodeSavedState>("/api/v1/leetcode/analyze", {
        method: "POST",
        body: { username: clean, track: targetTrack },
      });
      setModuleData("leetcode", res as unknown as Record<string, unknown>);
      if (!overrideTrack) setActiveTab("diagnostics");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch LeetCode profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleApplyManual = async (overrideTrack?: string) => {
    const targetTrack = overrideTrack || track;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<LeetCodeSavedState>("/api/v1/leetcode/manual", {
        method: "POST",
        body: { easy: mEasy, medium: mMed, hard: mHard, track: targetTrack },
      });
      setModuleData("leetcode", res as unknown as Record<string, unknown>);
      if (!overrideTrack) setActiveTab("diagnostics");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to compute manual stats.");
    } finally {
      setLoading(false);
    }
  };

  const handleTrackChange = (nextTrack: string) => {
    setTrack(nextTrack);
    if (!saved) return;
    if (saved.stats.is_self_reported) {
      void handleApplyManual(nextTrack);
    } else if (username.trim()) {
      void handleFetchLive(undefined, nextTrack);
    }
  };

  const handleAnalyzeCode = async () => {
    if (!codeSnippet.trim()) {
      setError("Paste a code snippet to analyze.");
      return;
    }
    if (astEngine === "gemini" && !geminiKey) {
      setError("Configure your Gemini BYOK key or switch to Offline Python AST mode.");
      setByokModalOpen(true);
      return;
    }
    setAstLoading(true);
    setError(null);
    try {
      const res = await apiRequest<ComplexityResult>("/api/v1/leetcode/complexity", {
        method: "POST",
        body: { code_snippet: codeSnippet, engine: astEngine },
        geminiKey: astEngine === "gemini" ? geminiKey : undefined,
      });
      setAstResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Complexity analysis failed.");
    } finally {
      setAstLoading(false);
    }
  };

  const handleExportPdf = async () => {
    if (!saved) return;
    setExporting(true);
    setError(null);
    try {
      await apiDownloadBlob(
        "/api/v1/leetcode/export/pdf",
        {
          method: "POST",
          body: { stats: saved.stats, audit: saved.audit, roadmap: saved.roadmap },
        },
        `DevPilot_LeetCode_${saved.stats.username.replace(/\W+/g, "_")}.pdf`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF export failed.");
    } finally {
      setExporting(false);
    }
  };

  const rankText =
    saved && saved.stats.ranking > 0
      ? `#${saved.stats.ranking.toLocaleString()}`
      : "Self-Reported (Unranked)";

  const subPatterns = saved?.audit.sub_pattern_coverage
    ? Object.entries(saved.audit.sub_pattern_coverage)
    : [];

  return (
    <MotionSection className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-emerald-brand">
            04 · Algorithmic diagnostics &amp; AST lab
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-[-0.025em] text-ink-primary sm:text-3xl">
            LeetCode Coach
          </h1>
          <p className="mt-1.5 max-w-[60ch] text-sm text-ink-muted">
            Live GraphQL contest &amp; 30-day recency telemetry, de-inflated 8-pillar radar,
            sub-pattern blind spots, adaptive roadmaps, and real Python AST complexity analysis.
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
            {exporting ? "Exporting..." : "Export PDF Report"}
          </Button>
        )}
      </div>

      {/* Engine Capability & Demo Mode Bar */}
      <EngineCapabilityBanner
        offlineLabel="GraphQL stats, 8-pillar radar & Python AST complexity"
        geminiUpgradeLabel="cross-language complexity hints & deeper explanations"
        isDemoActive={Boolean((saved as (LeetCodeSavedState & { _isDemo?: boolean }) | null)?._isDemo)}
        onLoadDemo={() => {
          setError(null);
          setModuleData("leetcode", DEMO_LEETCODE_PAYLOAD);
          setActiveTab("diagnostics");
        }}
        onExitDemo={() => setModuleData("leetcode", null)}
      />

      {/* Ingestion Strip */}
      <Panel shimmer={loading} className="p-4">
        <form onSubmit={(e) => void handleFetchLive(e)} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="LeetCode handle (e.g. neal_wu, lee215)"
            className="h-10 flex-1 rounded-control border border-line bg-inset px-3 font-mono text-sm text-ink-primary outline-none focus:border-cobalt"
          />
          <Button type="submit" variant="primary" size="lg" disabled={loading}>
            {loading ? "Fetching GraphQL..." : "Analyze Handle"}
          </Button>
        </form>

        <div className="mt-3 border-t border-line-subtle pt-3">
          <button
            type="button"
            onClick={() => setManualOpen((v) => !v)}
            className="flex items-center gap-1.5 font-mono text-[11px] text-ink-muted hover:text-ink-primary"
          >
            {manualOpen ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            Self-Reported Offline Mode (No Ranking Fabricated)
          </button>

          {manualOpen && (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:items-end">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-ink-subtle">
                  Easy Solved
                </label>
                <input
                  type="number"
                  min={0}
                  max={2000}
                  value={mEasy}
                  onChange={(e) => setMEasy(Number(e.target.value) || 0)}
                  className="h-9 w-full rounded-control border border-line bg-inset px-3 font-mono text-xs text-ink-primary tabular-nums outline-none focus:border-cobalt"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-ink-subtle">
                  Medium Solved
                </label>
                <input
                  type="number"
                  min={0}
                  max={3000}
                  value={mMed}
                  onChange={(e) => setMMed(Number(e.target.value) || 0)}
                  className="h-9 w-full rounded-control border border-line bg-inset px-3 font-mono text-xs text-ink-primary tabular-nums outline-none focus:border-cobalt"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-ink-subtle">
                  Hard Solved
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={mHard}
                  onChange={(e) => setMHard(Number(e.target.value) || 0)}
                  className="h-9 w-full rounded-control border border-line bg-inset px-3 font-mono text-xs text-ink-primary tabular-nums outline-none focus:border-cobalt"
                />
              </div>
              <Button variant="secondary" onClick={() => void handleApplyManual()} disabled={loading}>
                Score Self-Reported
              </Button>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-control border border-status-critical/30 bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Panel>

      {/* Tabs remain accessible even without a profile so AST Lab works immediately */}
      <TabsBar
        layoutPrefix="leetcode-tabs"
        activeId={activeTab}
        onChange={(id) =>
          setActiveTab(id as "diagnostics" | "roadmap" | "ast" | "export")
        }
        tabs={[
          { id: "diagnostics", label: "8-Pillar Diagnostics" },
          { id: "roadmap", label: "Adaptive Roadmap", count: saved?.roadmap.length },
          { id: "ast", label: "AST Complexity Lab" },
          { id: "export", label: "Export" },
        ]}
      />

      {activeTab === "ast" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Panel shimmer={astLoading} className="p-4 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                <Terminal className="h-3.5 w-3.5 text-cobalt" />
                Source Code (Python AST / Cross-Language Fallback)
              </span>
              <div className="flex items-center gap-1 rounded-control border border-line bg-inset p-0.5">
                <button
                  type="button"
                  onClick={() => setAstEngine("offline")}
                  className={cn(
                    "rounded px-2 py-1 font-mono text-[10px]",
                    astEngine === "offline"
                      ? "bg-cobalt-muted text-cobalt"
                      : "text-ink-subtle hover:text-ink-primary"
                  )}
                >
                  Python AST
                </button>
                <button
                  type="button"
                  onClick={() => setAstEngine("gemini")}
                  className={cn(
                    "rounded px-2 py-1 font-mono text-[10px]",
                    astEngine === "gemini"
                      ? "bg-teal-muted text-teal"
                      : "text-ink-subtle hover:text-ink-primary"
                  )}
                >
                  Gemini BYOK {geminiKey ? "●" : ""}
                </button>
              </div>
            </div>
            <div className="overflow-hidden rounded-control border border-line bg-codebg">
              <div className="flex items-center justify-between border-b border-line bg-sidebar px-3.5 py-2 font-mono text-[11px] text-ink-subtle">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-sage/85" />
                  solution.py
                </span>
                <span className="text-ice">
                  {astEngine === "offline" ? "Python 3 · AST" : "Gemini BYOK"}
                </span>
              </div>
              <div className="flex bg-codebg font-mono text-xs leading-relaxed">
                <div
                  aria-hidden="true"
                  className="select-none border-r border-line-subtle bg-sidebar/60 px-3 py-4 text-right text-[11px] text-ink-subtle tabular-nums"
                >
                  {codeSnippet.split("\n").map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                <textarea
                  aria-label="Source code editor"
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  spellCheck={false}
                  className="block min-h-[288px] flex-1 resize-y bg-transparent p-4 font-mono text-xs leading-relaxed text-ink-primary outline-none focus:ring-1 focus:ring-inset focus:ring-sage/50"
                />
              </div>
            </div>
            <div className="mt-3 flex justify-end">
              <Button variant="primary" size="sm" onClick={() => void handleAnalyzeCode()} disabled={astLoading}>
                {astLoading ? "Parsing AST..." : "Analyze Complexity"}
              </Button>
            </div>
          </Panel>

          <Panel className="p-5 lg:col-span-5">
            <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
              Complexity Telemetry
            </div>
            {astLoading ? (
              <ModuleLoadingSkeleton label="Parsing Python AST..." variant="editor" />
            ) : !astResult ? (
              <p className="text-xs leading-relaxed text-ink-muted">
                Click <span className="font-mono text-ink-primary">Analyze Complexity</span> to run
                real Python <code className="font-mono text-teal">ast.NodeVisitor</code> loop
                nesting, halving, recursion/memoization, and anti-pattern detection.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-control border border-line bg-inset p-3">
                    <div className="font-mono text-[10px] uppercase text-ink-subtle">Time</div>
                    <div className="mt-1 font-mono text-xl font-semibold text-cobalt tabular-nums">
                      {astResult.time_complexity}
                    </div>
                  </div>
                  <div className="rounded-control border border-line bg-inset p-3">
                    <div className="font-mono text-[10px] uppercase text-ink-subtle">Space</div>
                    <div className="mt-1 font-mono text-xl font-semibold text-teal tabular-nums">
                      {astResult.space_complexity}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={astResult.is_optimal ? "strong" : "warn"} dot>
                    {astResult.is_optimal ? "Optimal / Solid" : "Optimization Available"}
                  </StatusBadge>
                  <StatusBadge tone="neutral">{astResult.detected_pattern}</StatusBadge>
                  {astResult.analysis_method && (
                    <StatusBadge tone="baseline">{astResult.analysis_method}</StatusBadge>
                  )}
                </div>

                <div className="rounded-control border border-line bg-inset p-3.5 text-xs leading-relaxed text-ink-primary">
                  {astResult.optimization_tip}
                </div>

                {astResult.anti_patterns && astResult.anti_patterns.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-status-critical">
                      Anti-Patterns Detected ({astResult.anti_patterns.length})
                    </div>
                    {astResult.anti_patterns.map((ap, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 rounded-control border border-status-critical/30 bg-status-critical-bg p-2.5 text-xs text-status-critical"
                      >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{ap}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Panel>
        </div>
      ) : !saved ? (
        <EmptyState
          title="No LeetCode profile loaded yet"
          description="Fetch a public handle above or use Self-Reported Offline Mode. The AST Complexity Lab tab works immediately without a profile."
          action={
            <Button variant="secondary" size="sm" onClick={() => setActiveTab("ast")}>
              Open AST Complexity Lab
            </Button>
          }
        />
      ) : activeTab === "diagnostics" ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Panel className="flex flex-col items-center justify-between p-5 lg:col-span-4">
              <div className="text-center">
                <div className="font-mono text-sm font-semibold text-ink-primary">
                  @{saved.stats.username}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-ink-subtle tabular-nums">
                  Rank: {rankText}
                </div>
              </div>
              <RadialGauge value={saved.audit.total_score} label="ALGO / 100" height={190} />
              <div className="flex flex-wrap justify-center gap-1.5">
                <StatusBadge tone="strong">Easy {saved.stats.easy_solved}</StatusBadge>
                <StatusBadge tone="warn">Med {saved.stats.medium_solved}</StatusBadge>
                <StatusBadge tone="critical">Hard {saved.stats.hard_solved}</StatusBadge>
                {(saved.stats.contest?.rating ?? 0) > 0 && (
                  <StatusBadge tone="cobalt">
                    Contest {Math.round(saved.stats.contest!.rating!)}
                  </StatusBadge>
                )}
                {saved.stats.submissions_last_30d !== undefined && (
                  <StatusBadge tone="teal">
                    30d ACs: {saved.stats.submissions_last_30d}
                  </StatusBadge>
                )}
              </div>
            </Panel>

            <Panel className="p-5 lg:col-span-8">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                  8-Pillar Algorithmic Radar (De-Inflated Counts)
                </span>
                <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                  Total Solved: {saved.stats.total_solved}
                </span>
              </div>
              <RadarDiagnostic
                indicators={saved.audit.radar_data.map((d) => ({
                  name: SHORT_PILLAR_LABEL[d.pillar] || d.pillar,
                  max: 100,
                }))}
                candidateValues={saved.audit.radar_data.map((d) => d.pct)}
                candidateName="Coverage %"
                height={295}
              />
            </Panel>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Panel className="p-5 lg:col-span-6">
              <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                5-Dimension Scorecard
              </div>
              <div className="space-y-3">
                {Object.values(saved.audit.dimensions).map((dim) => {
                  const pct = dim.max > 0 ? Math.round((dim.score / dim.max) * 100) : 0;
                  return (
                    <div key={dim.label}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-ink-primary">{dim.label}</span>
                        <span className="font-mono text-ink-muted tabular-nums">
                          {dim.score} / {dim.max}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-line-subtle">
                        <div className="h-full rounded-full bg-cobalt" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel className="p-5 lg:col-span-6">
              <div className="mb-3 font-mono text-[10px] uppercase tracking-[0.08em] text-status-strong">
                Strengths ({saved.audit.strengths.length})
              </div>
              <ul className="space-y-1.5 text-xs text-ink-muted">
                {saved.audit.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-strong" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
              <div className="mb-3 mt-5 border-t border-line pt-4 font-mono text-[10px] uppercase tracking-[0.08em] text-status-critical">
                Blind Spots ({saved.audit.blind_spots.length})
              </div>
              <ul className="space-y-1.5 text-xs text-ink-muted">
                {saved.audit.blind_spots.map((b, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-critical" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>

          {subPatterns.length > 0 && (
            <Panel className="p-5">
              <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                Sub-Pattern Mastery Grid
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {subPatterns.map(([name, info]) => (
                  <div
                    key={name}
                    className="flex items-center justify-between gap-2 rounded-control border border-line bg-inset px-3 py-2"
                  >
                    <span className="truncate text-xs text-ink-primary">{name}</span>
                    <StatusBadge
                      tone={
                        info.status === "Strong"
                          ? "strong"
                          : info.status === "Blind Spot"
                            ? "critical"
                            : "warn"
                      }
                    >
                      {info.solved}
                    </StatusBadge>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>
      ) : activeTab === "roadmap" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs text-ink-muted">
              Ordered by your weakest pillars & unexplored sub-patterns
            </span>
            <select
              value={track}
              onChange={(e) => handleTrackChange(e.target.value)}
              className="h-9 rounded-control border border-line bg-inset px-3 font-mono text-xs text-ink-primary outline-none focus:border-cobalt"
            >
              {TRACK_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Adaptive LeetCode roadmap"
            className="table-region rounded-panel border border-line bg-surface"
          >
            <table className="stack-table w-full text-left text-xs">
              <thead className="border-b border-line bg-sidebar font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                <tr>
                  <th scope="col" className="px-4 py-3">Problem</th>
                  <th scope="col" className="px-4 py-3">Difficulty</th>
                  <th scope="col" className="px-4 py-3">Pillar / Pattern</th>
                  <th scope="col" className="px-4 py-3">Priority Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {saved.roadmap.slice(0, 25).map((p, idx) => (
                  <tr key={`${p.name}-${idx}`} className="hover:bg-elevated/60">
                    <td data-label="Problem" className="px-4 py-3 font-medium text-ink-primary">
                      {p.url && p.url.startsWith("https://") ? (
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:text-sage"
                        >
                          {p.name}
                          <ExternalLink className="h-3 w-3 text-ink-subtle" />
                        </a>
                      ) : (
                        p.name
                      )}
                    </td>
                    <td data-label="Difficulty" className="px-4 py-3">
                      <StatusBadge
                        tone={
                          p.difficulty === "Easy"
                            ? "strong"
                            : p.difficulty === "Hard"
                              ? "critical"
                              : "warn"
                        }
                      >
                        {p.difficulty}
                      </StatusBadge>
                    </td>
                    <td data-label="Pattern" className="px-4 py-3 font-mono text-[11px] text-ink-muted">
                      {p.sub_pattern || p.pillar}
                    </td>
                    <td data-label="Reason" className="px-4 py-3 text-ink-muted">{p.priority_reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <Panel className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <h3 className="font-display text-sm font-semibold text-ink-primary">
              Export LeetCode Algorithmic Readiness PDF
            </h3>
            <p className="mt-1 text-xs text-ink-muted">
              Includes 8-pillar scores, blind spots, contest/recency metrics, and your prioritized{" "}
              {track} roadmap.
            </p>
          </div>
          <Button variant="primary" onClick={() => void handleExportPdf()} disabled={exporting}>
            <Download className="h-4 w-4" />
            {exporting ? "Exporting..." : "Download PDF Report"}
          </Button>
        </Panel>
      )}
    </MotionSection>
  );
}
