"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Download,
  Plus,
  RotateCcw,
} from "lucide-react";
import { useDevPilot } from "@/lib/store";
import { computeUnifiedErs } from "@/lib/ers";
import { apiDownloadBlob, apiRequest } from "@/lib/api";
import { MotionSection } from "@/components/motion/MotionSection";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { MetricTile } from "@/components/ui/MetricTile";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TabsBar } from "@/components/ui/TabsBar";
import { EngineCapabilityBanner } from "@/components/ui/EngineCapabilityBanner";
import { RadialGauge } from "@/components/charts/RadialGauge";
import { RadarDiagnostic } from "@/components/charts/RadarDiagnostic";
import {
  PipelineManager,
  type PipelineAnalytics,
  type PipelineApplication,
} from "@/components/modules/dashboard/PipelineManager";
import { cn } from "@/lib/cn";

interface MilestoneItem {
  id: string;
  category: string;
  title: string;
  desc?: string;
  priority?: string;
  completed: boolean;
}

interface PillarInfo {
  name: string;
  score: number;
  benchmark: number;
  gap: number;
  tested: boolean;
  status: string;
  advice?: string;
  page?: string;
}

interface ReadinessPayload {
  composite_score: number;
  grade: string;
  grade_label: string;
  outlook: string;
  target_tier: string;
  tier_verdict: string;
  tested_count: number;
  pillars: Record<string, PillarInfo>;
  strengths: string[];
  bottlenecks: string[];
  action_items: string[];
}

interface StrategyPayload {
  ai_engine?: string;
  executive_verdict: string;
  strongest_pillar: string;
  priority_gap: string;
  sprint_plan: Array<{ week: string; focus: string; action: string }>;
  recruiter_advice?: string;
}

interface DashboardDefaults {
  milestones: MilestoneItem[];
  company_tiers: Record<string, unknown>;
  pipeline_stages: string[];
  sample_pipeline: PipelineApplication[];
}

const PILLAR_ROUTES: Record<string, string> = {
  resume: "/app/resume",
  github: "/app/github",
  interview: "/app/interview",
  leetcode: "/app/leetcode",
};

const EMPTY_ANALYTICS: PipelineAnalytics = {
  total: 0,
  active: 0,
  interviews: 0,
  offers: 0,
  rejected: 0,
  interview_rate: 0,
  offer_rate: 0,
  by_stage: {},
};

function readScore(obj: unknown, ...path: string[]): number | null {
  let curr: unknown = obj;
  for (const key of path) {
    if (!curr || typeof curr !== "object") return null;
    curr = (curr as Record<string, unknown>)[key];
  }
  return typeof curr === "number" && Number.isFinite(curr) ? Math.round(curr) : null;
}

export default function PlacementDashboardPage() {
  const { modules, setModuleData, geminiKey, setByokModalOpen } = useDevPilot();

  const savedPlacement = modules.placement as {
    candidate_name?: string;
    target_date?: string;
    target_tier?: string;
    milestones?: MilestoneItem[];
    pipeline?: PipelineApplication[];
    readiness?: ReadinessPayload;
    strategy?: StrategyPayload;
  } | null;

  const [defaults, setDefaults] = useState<DashboardDefaults | null>(null);
  const [candidateName, setCandidateName] = useState(savedPlacement?.candidate_name || "Candidate");
  const [targetDate, setTargetDate] = useState(
    savedPlacement?.target_date || `${new Date().getFullYear()}-12-01`
  );
  const [targetTier, setTargetTier] = useState(
    savedPlacement?.target_tier || "Tier-1 (FAANG / Quant / HFT / Top Unicorn)"
  );

  // Strictly opt-in presets (never applied automatically)
  const [presetScores, setPresetScores] = useState<{
    resume: number | null;
    github: number | null;
    interview: number | null;
    leetcode: number | null;
  } | null>(null);
  const [presetsOpen, setPresetsOpen] = useState(false);

  const [milestones, setMilestones] = useState<MilestoneItem[]>(savedPlacement?.milestones || []);
  const [pipeline, setPipeline] = useState<PipelineApplication[]>(savedPlacement?.pipeline || []);
  const [readiness, setReadiness] = useState<ReadinessPayload | null>(
    savedPlacement?.readiness || null
  );
  const [strategy, setStrategy] = useState<StrategyPayload | null>(savedPlacement?.strategy || null);
  const [stratEngine, setStratEngine] = useState<"hf" | "gemini">("hf");
  const [stratLoading, setStratLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"sprint" | "milestones" | "pipeline" | "dossier">(
    "sprint"
  );

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === "#pipeline") setActiveTab("pipeline");
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState("");
  const [newMilestoneCat, setNewMilestoneCat] = useState("Custom Sprint");

  // Load static defaults once
  useEffect(() => {
    void (async () => {
      try {
        const res = await apiRequest<DashboardDefaults>("/api/v1/dashboard/defaults");
        setDefaults(res);
        setMilestones((prev) => (prev.length ? prev : res.milestones.map((m) => ({ ...m }))));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load dashboard defaults from API.");
      }
    })();
  }, []);

  const liveScores = useMemo(
    () => ({
      resume: readScore(modules.resume, "ats", "total"),
      github: readScore(modules.github, "audit", "total_score"),
      interview: readScore(modules.interview, "session", "total_score"),
      leetcode: readScore(modules.leetcode, "audit", "total_score"),
    }),
    [modules.resume, modules.github, modules.interview, modules.leetcode]
  );

  const effScores = presetScores || liveScores;
  const displayErs = useMemo(() => computeUnifiedErs(effScores), [effScores]);

  // Compute real ERS from backend whenever scores or target tier change
  useEffect(() => {
    void (async () => {
      try {
        const res = await apiRequest<ReadinessPayload>("/api/v1/dashboard/readiness", {
          method: "POST",
          body: {
            resume_score: effScores.resume,
            github_score: effScores.github,
            interview_score: effScores.interview,
            leetcode_score: effScores.leetcode,
            target_tier: targetTier,
          },
        });
        setReadiness(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Readiness computation failed.");
      }
    })();
  }, [effScores.resume, effScores.github, effScores.interview, effScores.leetcode, targetTier]);

  // Persist real placement edits (debounced; never overwrite Firestore while simulation presets are active)
  useEffect(() => {
    if (!readiness || presetScores) return;
    const timer = window.setTimeout(() => {
      setModuleData("placement", {
        candidate_name: candidateName,
        target_date: targetDate,
        target_tier: targetTier,
        readiness,
        milestones,
        pipeline,
        strategy,
      });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [candidateName, targetDate, targetTier, readiness, milestones, pipeline, strategy, presetScores, setModuleData]);

  const milestoneProgress = useMemo(() => {
    const total = milestones.length;
    const completed = milestones.filter((m) => m.completed).length;
    const pct = total ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pct };
  }, [milestones]);

  const pipelineAnalytics = useMemo<PipelineAnalytics>(() => {
    if (!pipeline.length) return EMPTY_ANALYTICS;
    const stages = defaults?.pipeline_stages || [
      "Wishlist",
      "Applied",
      "OA / Screen",
      "Technical Round",
      "Final Round",
      "Offer Received",
      "Archived / Rejected",
    ];
    const by_stage: Record<string, number> = {};
    stages.forEach((s) => (by_stage[s] = 0));
    pipeline.forEach((a) => {
      by_stage[a.stage] = (by_stage[a.stage] || 0) + 1;
    });
    const total = pipeline.length;
    const rejected = by_stage["Archived / Rejected"] || 0;
    const wishlist = by_stage["Wishlist"] || 0;
    const offers = by_stage["Offer Received"] || 0;
    const interviews =
      (by_stage["OA / Screen"] || 0) +
      (by_stage["Technical Round"] || 0) +
      (by_stage["Final Round"] || 0) +
      offers;
    const active = Math.max(0, total - rejected - wishlist);
    const applied = total - wishlist;
    return {
      total,
      active,
      interviews,
      offers,
      rejected,
      interview_rate: applied > 0 ? Math.round((interviews / applied) * 1000) / 10 : 0,
      offer_rate: applied > 0 ? Math.round((offers / applied) * 1000) / 10 : 0,
      by_stage,
    };
  }, [pipeline, defaults?.pipeline_stages]);

  const handleGenerateStrategy = async () => {
    if (!readiness) return;
    if (stratEngine === "gemini" && !geminiKey) {
      setError("Configure your Gemini BYOK key or switch to Deterministic strategy.");
      setByokModalOpen(true);
      return;
    }
    setStratLoading(true);
    setError(null);
    try {
      const res = await apiRequest<StrategyPayload>("/api/v1/dashboard/strategy", {
        method: "POST",
        body: { placement_data: readiness, engine: stratEngine },
        geminiKey: stratEngine === "gemini" ? geminiKey : undefined,
      });
      setStrategy(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Strategy generation failed.");
    } finally {
      setStratLoading(false);
    }
  };

  const handleExportDossier = async () => {
    if (!readiness) return;
    setExporting(true);
    setError(null);
    try {
      await apiDownloadBlob(
        "/api/v1/dashboard/export/pdf",
        {
          method: "POST",
          body: {
            candidate_name: candidateName,
            readiness,
            milestones_progress: milestoneProgress,
            pipeline_analytics: pipelineAnalytics,
            applications: pipeline,
          },
        },
        `${candidateName.replace(/\W+/g, "_") || "Candidate"}_Placement_Dossier.pdf`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dossier PDF export failed.");
    } finally {
      setExporting(false);
    }
  };

  const toggleMilestone = (id: string) => {
    const next = milestones.map((m) => (m.id === id ? { ...m, completed: !m.completed } : m));
    setMilestones(next);
  };

  const addCustomMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;
    setMilestones((prev) => [
      ...prev,
      {
        id: `custom_${Date.now()}`,
        category: newMilestoneCat,
        title: newMilestoneTitle.trim(),
        priority: "Medium",
        completed: false,
      },
    ]);
    setNewMilestoneTitle("");
  };

  const daysRemaining = Math.ceil(
    (new Date(`${targetDate}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000
  );
  const tierNames = defaults
    ? Object.keys(defaults.company_tiers)
    : ["Tier-1 (FAANG / Quant / HFT / Top Unicorn)"];

  const pillarList = readiness ? Object.entries(readiness.pillars) : [];

  return (
    <MotionSection className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-emerald-brand">
            05 · Unified readiness &amp; pipeline
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-[-0.025em] text-ink-primary sm:text-3xl">
            Placement Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone={presetScores ? "warn" : "teal"} dot>
            {presetScores ? "Simulation Preset Active" : "Live Session Telemetry"}
          </StatusBadge>
          {readiness && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleExportDossier()}
              disabled={exporting}
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? "Exporting..." : "Dossier PDF"}
            </Button>
          )}
        </div>
      </div>

      {/* Engine Capability & Demo Mode Bar */}
      <EngineCapabilityBanner
        offlineLabel="ERS gauge, 4-pillar radar, milestones & pipeline tracker"
        geminiUpgradeLabel="AI-written 4-week executive sprint narrative"
        isDemoActive={Boolean(presetScores)}
        onLoadDemo={() => {
          setPresetScores({ resume: 78, github: 76, interview: 74, leetcode: 77 });
          if (defaults?.sample_pipeline?.length && pipeline.length === 0) {
            setPipeline(defaults.sample_pipeline);
          }
        }}
        onExitDemo={() => {
          setPresetScores(null);
        }}
        demoLabel="Try Demo Profile"
      />

      {/* Config Bar */}
      <Panel className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-ink-subtle">
              Candidate Name
            </label>
            <input
              type="text"
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
              className="h-9 w-full rounded-control border border-line bg-inset px-3 text-xs text-ink-primary outline-none focus:border-cobalt"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-ink-subtle">
              Target Date ({daysRemaining > 0 ? `${daysRemaining}d left` : "Active"})
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="h-9 w-full rounded-control border border-line bg-inset px-3 font-mono text-xs text-ink-primary outline-none focus:border-cobalt"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block font-mono text-[10px] uppercase text-ink-subtle">
              Target Company Tier
            </label>
            <select
              value={targetTier}
              onChange={(e) => setTargetTier(e.target.value)}
              className="min-h-[38px] w-full rounded-control border border-line bg-inset px-3 py-1.5 text-xs text-ink-primary outline-none focus:border-coral"
            >
              {tierNames.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 border-t border-line-subtle pt-3">
          <button
            type="button"
            onClick={() => setPresetsOpen((v) => !v)}
            className="flex items-center gap-1.5 font-mono text-[11px] text-ink-muted hover:text-ink-primary"
          >
            {presetsOpen ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            Opt-In Calibration Presets (Simulation Only)
          </button>
          {presetsOpen && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPresetScores({ resume: 88, github: 82, interview: 85, leetcode: 92 })}
              >
                FAANG Ready
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPresetScores({ resume: 78, github: 72, interview: 72, leetcode: 74 })}
              >
                Unicorn Contender
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPresetScores({ resume: 62, github: 50, interview: 52, leetcode: 46 })}
              >
                Early Prep
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setPresetScores(null)}>
                <RotateCcw className="h-3.5 w-3.5" /> Sync Live Scores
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

      {/* Row 1: ERS Gauge + 4-Pillar Dual-Trace Radar */}
      {readiness && (
        <>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Panel className="flex flex-col items-center justify-between p-5 lg:col-span-4">
              <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                Engineering Readiness Score
              </div>
              {displayErs.score === null ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 py-8 text-center">
                  <div className="font-mono text-4xl font-semibold text-ink-subtle">--</div>
                  <div className="text-sm font-medium text-ink-primary">Not scored yet</div>
                  <p className="max-w-[26ch] text-xs leading-relaxed text-ink-muted">
                    No readiness score is invented before your first diagnostic. Run a scan to compute
                    your real ERS.
                  </p>
                  <Link href="/app/resume">
                    <Button variant="primary" size="sm">
                      Run Resume Scan
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              ) : (
                <>
                  <RadialGauge value={displayErs.score} label="ERS / 100" height={195} />
                  <div className="space-y-1.5 text-center">
                    <div className="flex flex-wrap justify-center gap-2">
                      <StatusBadge
                        tone={
                          displayErs.score >= 80
                            ? "strong"
                            : displayErs.score >= 55
                              ? "warn"
                              : "critical"
                        }
                        dot
                      >
                        Grade {displayErs.grade}
                      </StatusBadge>
                      <StatusBadge tone={displayErs.isPartial ? "warn" : "neutral"}>
                        {displayErs.isPartial
                          ? `${displayErs.testedCount}/4 Tested · Partial`
                          : `${displayErs.testedCount}/4 Tested`}
                      </StatusBadge>
                    </div>
                    <div className="text-xs font-medium text-ink-primary">
                      {displayErs.gradeLabel}
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      {displayErs.isPartial
                        ? `Mean of ${displayErs.testedCount} completed pillar${displayErs.testedCount === 1 ? "" : "s"} — complete the remaining ${4 - displayErs.testedCount} for a full tier verdict.`
                        : readiness.tier_verdict}
                    </div>
                  </div>
                </>
              )}
            </Panel>

            <Panel className="p-5 lg:col-span-8">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                  4-Pillar Polar Readiness Radar
                </span>
                <span className="font-mono text-[10px] text-teal">
                  vs {targetTier.split(" ")[0]} Benchmark
                </span>
              </div>
              <RadarDiagnostic
                indicators={pillarList.map(([, p]) => ({ name: p.name, max: 100 }))}
                candidateValues={pillarList.map(([, p]) => (p.tested ? p.score : 0))}
                benchmarkValues={pillarList.map(([, p]) => p.benchmark)}
                candidateName={candidateName}
                benchmarkName={`${targetTier.split(" ")[0]} Target`}
                height={290}
              />
            </Panel>
          </div>

          {/* Row 2: 4 Pillar MetricTiles */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pillarList.map(([id, p]) => (
              <MetricTile
                key={id}
                label={p.name}
                value={p.tested ? p.score : null}
                suffix={p.tested ? "/100" : ""}
                delta={`Target ${p.benchmark}`}
                badgeText={p.tested ? p.status : "NOT TESTED"}
                benchmark={p.benchmark}
                footer={
                  <Link
                    href={PILLAR_ROUTES[id] || "/app/dashboard"}
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-cobalt hover:underline"
                  >
                    {p.tested ? "Re-run diagnostic" : `Launch ${p.name}`}
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                }
              />
            ))}
          </div>
        </>
      )}

      {/* Tabs */}
      <div id="pipeline" className="scroll-mt-20">
        <TabsBar
        layoutPrefix="dashboard-tabs"
        activeId={activeTab}
        onChange={(id) =>
          setActiveTab(id as "sprint" | "milestones" | "pipeline" | "dossier")
        }
        tabs={[
          { id: "sprint", label: "Sprint & Strategy" },
          {
            id: "milestones",
            label: "Milestones",
            count: milestoneProgress.total,
          },
          {
            id: "pipeline",
            label: "Application Pipeline",
            count: pipeline.length,
          },
          { id: "dossier", label: "Dossier Export" },
        ]}
      />
      </div>

      {activeTab === "sprint" && (
        <div className="space-y-4">
          <Panel shimmer={stratLoading} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-1 rounded-control border border-line bg-inset p-1">
              <button
                type="button"
                onClick={() => setStratEngine("hf")}
                className={cn(
                  "rounded px-2.5 py-1 font-mono text-[11px]",
                  stratEngine === "hf" ? "bg-cobalt-muted text-cobalt" : "text-ink-subtle"
                )}
              >
                Deterministic (Grounded)
              </button>
              <button
                type="button"
                onClick={() => setStratEngine("gemini")}
                className={cn(
                  "rounded px-2.5 py-1 font-mono text-[11px]",
                  stratEngine === "gemini" ? "bg-teal-muted text-teal" : "text-ink-subtle"
                )}
              >
                Gemini BYOK {geminiKey ? "●" : ""}
              </button>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => void handleGenerateStrategy()}
              disabled={stratLoading || !readiness}
            >
              {stratLoading ? "Synthesizing..." : "Generate 4-Week Strategy"}
            </Button>
          </Panel>

          {strategy && (
            <div className="space-y-4">
              <Panel className="p-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                    Executive Verdict
                  </span>
                  <StatusBadge tone="teal">{strategy.ai_engine || "Grounded"}</StatusBadge>
                </div>
                <p className="text-sm leading-relaxed text-ink-primary">
                  {strategy.executive_verdict}
                </p>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-control border border-status-strong/30 bg-status-strong-bg p-3">
                    <div className="font-mono text-[10px] uppercase text-status-strong">
                      Strongest Verified Signal
                    </div>
                    <div className="mt-1 text-xs font-medium text-ink-primary">
                      {strategy.strongest_pillar}
                    </div>
                  </div>
                  <div className="rounded-control border border-status-critical/30 bg-status-critical-bg p-3">
                    <div className="font-mono text-[10px] uppercase text-status-critical">
                      Priority Gap
                    </div>
                    <div className="mt-1 text-xs font-medium text-ink-primary">
                      {strategy.priority_gap}
                    </div>
                  </div>
                </div>
              </Panel>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                {strategy.sprint_plan.map((w, idx) => (
                  <Panel key={idx} className="p-4">
                    <div className="font-mono text-[10px] uppercase tracking-wide text-cobalt">
                      {w.week}
                    </div>
                    <div className="mt-2 font-display text-sm font-semibold text-ink-primary">
                      {w.focus}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-ink-muted">{w.action}</p>
                  </Panel>
                ))}
              </div>
            </div>
          )}

          {readiness && (
            <Panel className="p-5">
              <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                Prioritized Action Items
              </div>
              <ul className="space-y-1.5 text-xs text-ink-muted">
                {readiness.action_items.map((a, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-cobalt">{i + 1}.</span>
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      )}

      {activeTab === "milestones" && (
        <div className="space-y-4">
          <Panel className="p-4">
            <div className="mb-2 flex items-center justify-between font-mono text-xs tabular-nums">
              <span className="text-ink-muted">
                Sprint Completion: {milestoneProgress.completed} / {milestoneProgress.total}
              </span>
              <span className="text-cobalt">{milestoneProgress.pct}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-line-subtle">
              <div
                className="h-full rounded-full bg-cobalt transition-all duration-300"
                style={{ width: `${milestoneProgress.pct}%` }}
              />
            </div>
          </Panel>

          <div className="space-y-2">
            {milestones.map((m) => (
              <label
                key={m.id}
                className="flex cursor-pointer items-start justify-between gap-3 rounded-panel border border-line bg-surface px-4 py-3 hover:border-line-strong"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={m.completed}
                    onChange={() => toggleMilestone(m.id)}
                    className="mt-0.5 h-4 w-4 accent-[#E06D53]"
                  />
                  <div>
                    <div
                      className={cn(
                        "text-xs font-medium",
                        m.completed ? "text-ink-subtle line-through" : "text-ink-primary"
                      )}
                    >
                      {m.title}
                    </div>
                    {m.desc && <div className="mt-0.5 text-[11px] text-ink-muted">{m.desc}</div>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <StatusBadge tone="neutral">{m.category}</StatusBadge>
                  {m.priority && (
                    <StatusBadge tone={m.priority === "High" ? "critical" : "warn"}>
                      {m.priority}
                    </StatusBadge>
                  )}
                </div>
              </label>
            ))}
          </div>

          <Panel className="p-4">
            <form onSubmit={addCustomMilestone} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={newMilestoneTitle}
                onChange={(e) => setNewMilestoneTitle(e.target.value)}
                placeholder="Add custom milestone..."
                className="h-9 flex-1 rounded-control border border-line bg-inset px-3 text-xs text-ink-primary outline-none focus:border-cobalt"
              />
              <input
                type="text"
                value={newMilestoneCat}
                onChange={(e) => setNewMilestoneCat(e.target.value)}
                className="h-9 rounded-control border border-line bg-inset px-3 text-xs text-ink-primary outline-none focus:border-cobalt sm:w-44"
              />
              <Button type="submit" variant="primary" size="sm">
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  defaults && setMilestones(defaults.milestones.map((m) => ({ ...m })))
                }
              >
                Reset
              </Button>
            </form>
          </Panel>
        </div>
      )}

      {activeTab === "pipeline" && (
        <PipelineManager
          applications={pipeline}
          analytics={pipelineAnalytics}
          stages={defaults?.pipeline_stages || []}
          tierNames={tierNames}
          samplePipeline={defaults?.sample_pipeline || []}
          onChange={setPipeline}
          onError={setError}
        />
      )}

      {activeTab === "dossier" && (
        <Panel className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="space-y-1">
            <h3 className="font-display text-base font-semibold text-ink-primary">
              Executive Placement Dossier — {candidateName}
            </h3>
            <p className="text-xs text-ink-muted">
              ERS {readiness?.composite_score ?? "--"}/100 ({readiness?.grade ?? "N/A"}) ·{" "}
              {milestoneProgress.pct}% milestones · {pipelineAnalytics.total} tracked applications
            </p>
          </div>
          <Button
            variant="primary"
            onClick={() => void handleExportDossier()}
            disabled={exporting || !readiness}
          >
            <Download className="h-4 w-4" />
            {exporting ? "Exporting..." : "Download PDF Dossier"}
          </Button>
        </Panel>
      )}
    </MotionSection>
  );
}
