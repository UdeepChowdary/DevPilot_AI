"use client";

import React, { useRef, useState } from "react";
import {
  UploadCloud,
  Download,
  FileText,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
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
import { DEMO_RESUME_PAYLOAD } from "@/lib/demoData";
import { RadialGauge } from "@/components/charts/RadialGauge";
import {
  BulletDiffPane,
  type BulletAuditItem,
  type EnhancedBulletItem,
} from "@/components/modules/resume/BulletDiffPane";
import { cn } from "@/lib/cn";

interface AtsBreakdownItem {
  label: string;
  score: number;
  max: number;
}

interface ResumeApiResult {
  filename: string;
  resume_text: string;
  word_count: number;
  sections: Record<string, string>;
  ats: {
    total: number;
    breakdown: AtsBreakdownItem[];
    strengths: string[];
    weaknesses: string[];
    bullet_audits?: BulletAuditItem[];
    skill_verification?: {
      proven_skills: string[];
      claimed_only_skills: string[];
      evidence_ratio: number;
    };
    jd_tiers?: {
      matched_required?: string[];
      missing_required?: string[];
      matched_preferred?: string[];
      missing_preferred?: string[];
      required_match_rate?: number;
      has_explicit_tiers?: boolean;
    };
  };
  keywords: {
    matched: string[];
    missing: string[];
    resume_only?: string[];
    match_rate: number | null;
    resume_keywords?: string[];
    jd_keywords?: string[];
    jd_tiers?: {
      matched_required: string[];
      missing_required: string[];
      matched_preferred: string[];
      missing_preferred: string[];
      required_match_rate: number;
      has_explicit_tiers: boolean;
    };
  };
  enhanced_bullets: EnhancedBulletItem[];
  engine_used: string;
  jd_provided: boolean;
}

export default function ResumeAnalyzerPage() {
  const { modules, setModuleData, geminiKey, setByokModalOpen } = useDevPilot();
  const saved = modules.resume as unknown as ResumeApiResult | null;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [jdText, setJdText] = useState("");
  const [mode, setMode] = useState<"rule_based" | "gemini">("rule_based");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"keywords" | "bullets" | "sections">("keywords");
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  const result = saved;

  const handleFile = (file: File | undefined | null) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".docx") && !lower.endsWith(".txt")) {
      setError("Unsupported file type. Upload a .pdf, .docx, or .txt resume.");
      return;
    }
    setError(null);
    setSelectedFile(file);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError("Please select or drop a resume file first.");
      return;
    }
    if (mode === "gemini" && !geminiKey) {
      setError("No Gemini BYOK key configured. Opening credentials dialog or switch to Deterministic mode.");
      setByokModalOpen(true);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      if (jdText.trim()) formData.append("jd_text", jdText.trim());
      formData.append("enhancement_mode", mode);
      formData.append("max_bullets", "25");

      const data = await apiRequest<ResumeApiResult>("/api/v1/resume/analyze", {
        method: "POST",
        formData,
        geminiKey: mode === "gemini" ? geminiKey : undefined,
      });
      setModuleData("resume", data as unknown as Record<string, unknown>);
      setActiveTab("keywords");
      setOpenSections({});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze resume.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportPdf = async () => {
    if (!result) return;
    setExporting(true);
    setError(null);
    try {
      await apiDownloadBlob(
        "/api/v1/resume/export/pdf",
        { method: "POST", body: result },
        `DevPilot_Resume_${result.filename.replace(/\.[^.]+$/, "")}.pdf`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF export failed.");
    } finally {
      setExporting(false);
    }
  };

  const detectedSectionEntries = result?.sections
    ? Object.entries(result.sections).filter(([, txt]) => typeof txt === "string" && txt.trim().length > 0)
    : [];
  const keySectionCount = detectedSectionEntries.filter(([name]) => name !== "other").length;
  const skillVerif = result?.ats?.skill_verification;
  const jdTiers = result?.keywords?.jd_tiers || result?.ats?.jd_tiers;
  const hasCompleteResumeResult = Boolean(result?.ats && result?.keywords);

  return (
    <MotionSection className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-emerald-brand">
            01 · ATS &amp; evidence verification
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-[-0.025em] text-ink-primary sm:text-3xl">
            Resume Analyzer
          </h1>
          <p className="mt-1.5 max-w-[60ch] text-sm text-ink-muted">
            Section-weighted ATS diagnostics, skill alias normalization, proven-vs-claimed evidence
            checks, and split-pane bullet auditing.
          </p>
        </div>
        {result && (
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
        offlineLabel="ATS scoring, section parser, skill proof & rule-based diffs"
        geminiUpgradeLabel="LLM bullet rewrites & tailored wording"
        isDemoActive={Boolean((result as (ResumeApiResult & { _isDemo?: boolean }) | null)?._isDemo)}
        onLoadDemo={() => {
          setError(null);
          setModuleData("resume", DEMO_RESUME_PAYLOAD);
        }}
        onExitDemo={() => {
          setModuleData("resume", null);
          setSelectedFile(null);
        }}
      />

      {/* Control Strip */}
      <Panel shimmer={loading} className="p-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Upload Dropzone */}
          <div className="lg:col-span-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                1. Resume Document
              </span>
              <span className="font-mono text-[10px] text-ink-subtle">PDF · DOCX · TXT</span>
            </div>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "flex h-40 cursor-pointer flex-col items-center justify-center rounded-control border border-dashed px-4 text-center transition-colors",
                dragActive
                  ? "border-cobalt bg-cobalt-muted"
                  : selectedFile
                    ? "border-teal/50 bg-teal-muted"
                    : "border-line-strong bg-inset hover:border-cobalt/60"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              {selectedFile ? (
                <>
                  <FileText className="h-6 w-6 text-teal" strokeWidth={1.6} />
                  <p className="mt-2 max-w-full truncate font-mono text-xs font-medium text-ink-primary">
                    {selectedFile.name}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-ink-muted tabular-nums">
                    {(selectedFile.size / 1024).toFixed(1)} KB · Click to replace
                  </p>
                </>
              ) : (
                <>
                  <UploadCloud className="h-6 w-6 text-ink-subtle" strokeWidth={1.6} />
                  <p className="mt-2 text-xs font-medium text-ink-primary">
                    Drop resume here or click to browse
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-ink-subtle">
                    Up to 4 MB on Vercel (10 MB local)
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Job Description & Mode */}
          <div className="flex flex-col lg:col-span-7">
            <div className="mb-2 flex items-center justify-between">
              <label className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                2. Target Job Description (Optional)
              </label>
              <span className="font-mono text-[10px] text-ink-subtle">
                Enables Required vs. Preferred tiers
              </span>
            </div>
            <textarea
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste the target job description to unlock JD alignment scoring, alias normalization, and required vs. preferred skill gaps..."
              className="min-h-[112px] w-full resize-y rounded-control border border-line bg-inset px-3 py-2.5 text-xs leading-relaxed text-ink-primary outline-none focus:border-sage"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 rounded-control border border-line bg-inset p-1">
                <button
                  type="button"
                  onClick={() => setMode("rule_based")}
                  className={cn(
                    "rounded px-2.5 py-1 font-mono text-[11px] transition-colors",
                    mode === "rule_based"
                      ? "bg-cobalt-muted text-cobalt"
                      : "text-ink-subtle hover:text-ink-primary"
                  )}
                >
                  Deterministic
                </button>
                <button
                  type="button"
                  onClick={() => setMode("gemini")}
                  className={cn(
                    "rounded px-2.5 py-1 font-mono text-[11px] transition-colors",
                    mode === "gemini"
                      ? "bg-teal-muted text-teal"
                      : "text-ink-subtle hover:text-ink-primary"
                  )}
                >
                  Gemini BYOK {geminiKey ? "●" : ""}
                </button>
              </div>
              <Button
                variant="primary"
                onClick={() => void handleAnalyze()}
                disabled={loading || !selectedFile}
              >
                {loading ? "Scanning Resume..." : "Analyze Resume"}
              </Button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-control border border-status-critical/30 bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </Panel>

      {/* Results, Loading Skeleton, or Empty State */}
      {loading ? (
        <ModuleLoadingSkeleton label="Scanning resume sections and evidence..." variant="split" />
      ) : !result || !hasCompleteResumeResult ? (
        <EmptyState
          title="No resume telemetry yet"
          description="Upload a PDF, DOCX, or TXT resume above to inspect ATS score dimensions, verified skill evidence, bullet impact diffs, and raw section mapping."
        />
      ) : (
        <div className="space-y-6">
          {/* Row 1: Gauge + Breakdown */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Panel className="flex flex-col items-center justify-center p-4 lg:col-span-4">
              <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                Total ATS Score
              </div>
              <RadialGauge value={result.ats.total} label="ATS / 100" height={195} />
              <div className="mt-1 flex flex-wrap justify-center gap-1.5">
                <StatusBadge tone="neutral">{result.word_count} words</StatusBadge>
                <StatusBadge tone="cobalt">{keySectionCount} key sections</StatusBadge>
                <StatusBadge tone="teal">{result.engine_used}</StatusBadge>
              </div>
            </Panel>

            <Panel className="flex flex-col justify-between p-5 lg:col-span-8">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                    5-Dimension Score Breakdown
                  </span>
                  <span className="max-w-[260px] truncate font-mono text-[11px] text-ink-muted">
                    {result.filename}
                  </span>
                </div>
                <div className="space-y-3">
                  {result.ats.breakdown.map((dim) => {
                    const pct = dim.max > 0 ? Math.round((dim.score / dim.max) * 100) : 0;
                    const barColor =
                      pct >= 75 ? "bg-status-strong" : pct >= 50 ? "bg-status-warn" : "bg-status-critical";
                    return (
                      <div key={dim.label}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="text-ink-primary">{dim.label}</span>
                          <span className="font-mono text-ink-muted tabular-nums">
                            {dim.score} / {dim.max}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-line-subtle">
                          <div
                            className={cn("h-full rounded-full transition-all duration-500", barColor)}
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-line pt-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-status-strong">
                    Strengths ({result.ats.strengths.length})
                  </div>
                  <ul className="space-y-1 text-xs text-ink-muted">
                    {result.ats.strengths.slice(0, 4).map((s, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-strong" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-status-critical">
                    Gaps to Address ({result.ats.weaknesses.length})
                  </div>
                  <ul className="space-y-1 text-xs text-ink-muted">
                    {result.ats.weaknesses.slice(0, 4).map((w, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-critical" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Panel>
          </div>

          {/* Tabs */}
          <div className="space-y-4">
            <TabsBar
              layoutPrefix="resume-tabs"
              activeId={activeTab}
              onChange={(id) => setActiveTab(id as "keywords" | "bullets" | "sections")}
              tabs={[
                { id: "keywords", label: "Keywords & Evidence" },
                {
                  id: "bullets",
                  label: "Bullet Diff Audit",
                  count: result.enhanced_bullets.length,
                },
                {
                  id: "sections",
                  label: "Parsed Sections",
                  count: detectedSectionEntries.length,
                },
              ]}
            />

            {activeTab === "keywords" && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Skill Evidence Matrix */}
                <Panel className="p-5 lg:col-span-6">
                  <div className="flex items-center justify-between border-b border-line pb-3">
                    <h3 className="font-display text-sm font-semibold">
                      Proven vs. Claimed Skills
                    </h3>
                    {skillVerif && (
                      <StatusBadge tone={skillVerif.evidence_ratio >= 0.7 ? "strong" : "warn"}>
                        {Math.round(skillVerif.evidence_ratio * 100)}% Proven
                      </StatusBadge>
                    )}
                  </div>
                  {skillVerif ? (
                    <div className="mt-4 space-y-4">
                      <div>
                        <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-status-strong">
                          Verified in Experience / Projects ({skillVerif.proven_skills.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {skillVerif.proven_skills.length ? (
                            skillVerif.proven_skills.map((s) => (
                              <StatusBadge key={s} tone="strong">
                                {s}
                              </StatusBadge>
                            ))
                          ) : (
                            <span className="text-xs text-ink-subtle">None verified yet.</span>
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-status-warn">
                          Listed Only — Unbacked in Bullets ({skillVerif.claimed_only_skills.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {skillVerif.claimed_only_skills.length ? (
                            skillVerif.claimed_only_skills.map((s) => (
                              <StatusBadge key={s} tone="warn">
                                {s}
                              </StatusBadge>
                            ))
                          ) : (
                            <span className="text-xs text-status-strong">
                              Every listed skill has project/work evidence.
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-ink-subtle">
                      No skill verification payload returned.
                    </p>
                  )}
                </Panel>

                {/* JD Alignment */}
                <Panel className="p-5 lg:col-span-6">
                  <div className="flex items-center justify-between border-b border-line pb-3">
                    <h3 className="font-display text-sm font-semibold">
                      {result.jd_provided ? "JD Requirement Alignment" : "Extracted Resume Keywords"}
                    </h3>
                    {result.jd_provided && result.keywords.match_rate !== null && (
                      <StatusBadge
                        tone={result.keywords.match_rate >= 0.7 ? "strong" : result.keywords.match_rate >= 0.45 ? "warn" : "critical"}
                      >
                        {Math.round(result.keywords.match_rate * 100)}% Match
                      </StatusBadge>
                    )}
                  </div>

                  {result.jd_provided ? (
                    <div className="mt-4 space-y-4">
                      <div>
                        <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-status-strong">
                          Matched ({result.keywords.matched.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {result.keywords.matched.map((k) => (
                            <StatusBadge key={k} tone="strong">
                              {k}
                            </StatusBadge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-status-critical">
                          Missing from Resume ({result.keywords.missing.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {result.keywords.missing.length ? (
                            result.keywords.missing.map((k) => (
                              <StatusBadge key={k} tone="critical">
                                {k}
                              </StatusBadge>
                            ))
                          ) : (
                            <span className="text-xs text-status-strong">All JD keywords matched.</span>
                          )}
                        </div>
                      </div>
                      {jdTiers &&
                        ((jdTiers.missing_required?.length || 0) > 0 ||
                          (jdTiers.missing_preferred?.length || 0) > 0) && (
                          <div className="border-t border-line-subtle pt-3 text-xs text-ink-muted">
                            {jdTiers.missing_required && jdTiers.missing_required.length > 0 && (
                              <p>
                                <span className="font-mono text-status-critical">Missing Required:</span>{" "}
                                {jdTiers.missing_required.join(", ")}
                              </p>
                            )}
                            {jdTiers.missing_preferred && jdTiers.missing_preferred.length > 0 && (
                              <p className="mt-1">
                                <span className="font-mono text-status-warn">Missing Preferred:</span>{" "}
                                {jdTiers.missing_preferred.join(", ")}
                              </p>
                            )}
                          </div>
                        )}
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {(result.keywords.resume_keywords || result.keywords.matched).map((k) => (
                        <StatusBadge key={k} tone="cobalt">
                          {k}
                        </StatusBadge>
                      ))}
                    </div>
                  )}
                </Panel>
              </div>
            )}

            {activeTab === "bullets" && (
              <BulletDiffPane
                enhancedBullets={result.enhanced_bullets}
                bulletAudits={result.ats.bullet_audits || []}
              />
            )}

            {activeTab === "sections" && (() => {
              const selectedEntry =
                detectedSectionEntries.find(([name]) => openSections[name]) ||
                detectedSectionEntries[0];
              return (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  {/* Left: Document Outline */}
                  <div className="space-y-1.5 lg:col-span-4">
                    <div className="px-1 pb-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                      Document Structure ({detectedSectionEntries.length} sections)
                    </div>
                    {detectedSectionEntries.map(([name, text]) => {
                      const wc = text.trim().split(/\s+/).filter(Boolean).length;
                      const isActive = selectedEntry?.[0] === name;
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setOpenSections({ [name]: true })}
                          className={cn(
                            "flex w-full items-center justify-between rounded-control border px-3.5 py-2.5 text-left transition-colors",
                            isActive
                              ? "border-sage/40 bg-sage-muted text-ink-primary"
                              : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink-primary"
                          )}
                        >
                          <span className="font-mono text-xs font-semibold uppercase tracking-wide">
                            {name}
                          </span>
                          <span className="font-mono text-[11px] text-ink-subtle tabular-nums">
                            {wc}w
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right: Clean Section Reading Pane */}
                  <Panel className="lg:col-span-8">
                    {selectedEntry ? (
                      <>
                        <div className="flex items-center justify-between border-b border-line bg-sidebar px-5 py-3">
                          <span className="font-mono text-xs font-semibold uppercase tracking-wide text-sage">
                            {selectedEntry[0]}
                          </span>
                          <span className="font-mono text-[11px] text-ink-subtle tabular-nums">
                            {selectedEntry[1].trim().split(/\s+/).filter(Boolean).length} words
                          </span>
                        </div>
                        <pre className="max-h-[460px] overflow-auto whitespace-pre-wrap bg-codebg p-5 font-mono text-xs leading-[1.7] text-ink-secondary">
                          {selectedEntry[1]}
                        </pre>
                      </>
                    ) : (
                      <div className="p-8 text-center text-xs text-ink-subtle">
                        No sections parsed.
                      </div>
                    )}
                  </Panel>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </MotionSection>
  );
}
