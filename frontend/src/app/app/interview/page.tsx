"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Mic,
  RotateCcw,
  Square,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { useDevPilot } from "@/lib/store";
import { apiDownloadBlob, apiRequest } from "@/lib/api";
import { startAudioRecording, type AudioRecordingHandle } from "@/lib/audio";
import { MotionSection } from "@/components/motion/MotionSection";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EngineCapabilityBanner } from "@/components/ui/EngineCapabilityBanner";
import { DEMO_INTERVIEW_SESSION } from "@/lib/demoData";
import { RadialGauge } from "@/components/charts/RadialGauge";
import { AudioWaveform } from "@/components/modules/interview/AudioWaveform";
import { cn } from "@/lib/cn";

interface InterviewQuestion {
  id: number;
  category: string;
  question: string;
  context_reason?: string;
  suggested_framework?: string;
  key_expectations?: string[];
  ideal_answer?: string;
}

interface FollowUpProbe {
  follow_up_question: string;
  target_gap: string;
  hint?: string;
}

interface InterviewEvaluation {
  question_id: number;
  question: string;
  candidate_answer: string;
  overall_score: number;
  verdict: string;
  dimension_scores: {
    technical_depth: number;
    structure: number;
    communication: number;
    tradeoffs_metrics: number;
  };
  strengths: string[];
  areas_to_improve: string[];
  matched_expectations?: string[];
  missing_expectations?: string[];
  ideal_answer?: string;
  ai_engine?: string;
}

interface InterviewSession {
  total_score: number;
  grade: string;
  verdict: string;
  role: string;
  company_style: string;
  questions_completed: number;
  dimensions: Record<string, { score: number; max: number; label: string }>;
  all_strengths: string[];
  all_improvements: string[];
  evaluations: InterviewEvaluation[];
}

const ROLES = [
  "Backend Engineer / Systems",
  "Frontend Engineer / UI",
  "Full-Stack Software Engineer",
  "Machine Learning / AI Engineer",
  "DevOps / Cloud Platform Engineer",
  "General SDE-1 / Graduate Placement",
];

const STYLES = [
  "FAANG / Tier-1 Big Tech (High Bar, Deep Tradeoffs)",
  "High-Growth Tech Unicorn (Fast-Paced, Pragmatic)",
  "FinTech / Quantitative (Concurrency, Low-Latency)",
  "Early-Stage Startup (Broad Ownership, Agility)",
];

const FOCUS_OPTIONS = [
  "Mixed Technical & Behavioral (Standard Loop)",
  "Deep Technical Architecture & System Design",
  "Behavioral & STAR Leadership Experience",
];

const FILLER_REGEX = /\b(um|uh|like|basically|actually|sort of|kind of|you know)\b/gi;
const INTERVIEW_DRAFT_KEY = "devpilot_interview_draft_v1";

interface InterviewDraft {
  role: string;
  companyStyle: string;
  focus: string;
  numQ: number;
  engine: "hf" | "gemini";
  contextText: string;
  phase: "setup" | "active" | "summary";
  questions: InterviewQuestion[];
  qIdx: number;
  answers: Record<number, string>;
  evals: Record<number, InterviewEvaluation>;
  followUps: Record<number, FollowUpProbe | null>;
  session: InterviewSession | null;
}

export default function MockInterviewPage() {
  const { modules, setModuleData, geminiKey, setByokModalOpen } = useDevPilot();
  const cachedResume = modules.resume as { filename?: string; resume_text?: string } | null;
  const savedInterview = modules.interview as { session?: InterviewSession; _isDemo?: boolean } | null;

  // Setup state
  const [role, setRole] = useState(ROLES[0]);
  const [companyStyle, setCompanyStyle] = useState(STYLES[0]);
  const [focus, setFocus] = useState(FOCUS_OPTIONS[0]);
  const [numQ, setNumQ] = useState(3);
  const [engine, setEngine] = useState<"hf" | "gemini">("hf");
  const [contextText, setContextText] = useState(
    cachedResume?.resume_text ? cachedResume.resume_text.slice(0, 2000) : ""
  );
  const [uploadingResume, setUploadingResume] = useState(false);

  // Room state
  const [phase, setPhase] = useState<"setup" | "active" | "summary">(
    savedInterview?.session ? "summary" : "setup"
  );
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (phase !== "active") {
      setElapsedSec(0);
      return;
    }
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const formattedElapsed = `${String(Math.floor(elapsedSec / 60)).padStart(2, "0")}:${String(
    elapsedSec % 60
  ).padStart(2, "0")}`;
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [evals, setEvals] = useState<Record<number, InterviewEvaluation>>({});
  const [followUps, setFollowUps] = useState<Record<number, FollowUpProbe | null>>({});
  const [session, setSession] = useState<InterviewSession | null>(savedInterview?.session || null);
  const [showExpectations, setShowExpectations] = useState(false);

  // Audio recording state
  const recorderRef = useRef<AudioRecordingHandle | null>(null);
  const rafRef = useRef<number | null>(null);
  const [recording, setRecording] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[]>(Array(24).fill(0.1));
  const [transcribing, setTranscribing] = useState(false);

  // Async flags
  const [starting, setStarting] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currQ = questions[qIdx];
  const currAnswer = currQ ? answers[currQ.id] || "" : "";
  const currEval = currQ ? evals[currQ.id] : undefined;
  const currFollowUp = currQ ? followUps[currQ.id] : undefined;

  const liveMetrics = useMemo(() => {
    const trimmed = currAnswer.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const fillers = trimmed ? (trimmed.match(FILLER_REGEX) || []).length : 0;
    return { words, fillers };
  }, [currAnswer]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(INTERVIEW_DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as Partial<InterviewDraft>;
        if (draft.role) setRole(draft.role);
        if (draft.companyStyle) setCompanyStyle(draft.companyStyle);
        if (draft.focus) setFocus(draft.focus);
        if (typeof draft.numQ === "number") setNumQ(draft.numQ);
        if (draft.engine === "hf" || draft.engine === "gemini") setEngine(draft.engine);
        if (typeof draft.contextText === "string") setContextText(draft.contextText);
        if (Array.isArray(draft.questions) && draft.questions.length > 0) {
          setQuestions(draft.questions);
        }
        if (typeof draft.qIdx === "number") setQIdx(draft.qIdx);
        if (draft.answers && typeof draft.answers === "object") setAnswers(draft.answers);
        if (draft.evals && typeof draft.evals === "object") setEvals(draft.evals);
        if (draft.followUps && typeof draft.followUps === "object") setFollowUps(draft.followUps);
        if (draft.session) setSession(draft.session);
        if (draft.phase === "active" && Array.isArray(draft.questions) && draft.questions.length > 0) {
          setPhase("active");
        } else if (draft.phase === "summary" && draft.session) {
          setPhase("summary");
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setDraftHydrated(true);
    }
  }, []);

  // Persist non-demo interview room state so a stray reload never wipes background, question, answer, or score.
  useEffect(() => {
    if (!draftHydrated) return;
    const isDemoSession = Boolean(
      (session as (InterviewSession & { _isDemo?: boolean }) | null)?._isDemo ||
        savedInterview?._isDemo
    );
    if (isDemoSession && phase === "summary") return;
    try {
      const draft: InterviewDraft = {
        role,
        companyStyle,
        focus,
        numQ,
        engine,
        contextText,
        phase,
        questions,
        qIdx,
        answers,
        evals,
        followUps,
        session: isDemoSession ? null : session,
      };
      sessionStorage.setItem(INTERVIEW_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage errors
    }
  }, [
    draftHydrated,
    role,
    companyStyle,
    focus,
    numQ,
    engine,
    contextText,
    phase,
    questions,
    qIdx,
    answers,
    evals,
    followUps,
    session,
    savedInterview?._isDemo,
  ]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      recorderRef.current?.cancel();
    };
  }, []);

  const handleResumeUpload = async (file: File | undefined | null) => {
    if (!file) return;
    setUploadingResume(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("enhancement_mode", "rule_based");
      const res = await apiRequest<{ resume_text: string }>("/api/v1/resume/analyze", {
        method: "POST",
        formData,
      });
      setContextText(res.resume_text.slice(0, 2000));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse uploaded resume.");
    } finally {
      setUploadingResume(false);
    }
  };

  const handleStart = async () => {
    if (engine === "gemini" && !geminiKey) {
      setError("Configure your Gemini BYOK key or switch to Deterministic engine.");
      setByokModalOpen(true);
      return;
    }
    setStarting(true);
    setError(null);
    try {
      const res = await apiRequest<{ questions: InterviewQuestion[] }>(
        "/api/v1/interview/questions",
        {
          method: "POST",
          body: {
            role,
            company_style: companyStyle,
            category_focus: focus,
            resume_context: contextText,
            num_questions: numQ,
            engine,
          },
          geminiKey: engine === "gemini" ? geminiKey : undefined,
        }
      );
      setQuestions(res.questions);
      setQIdx(0);
      setAnswers({});
      setEvals({});
      setFollowUps({});
      setSession(null);
      setPhase("active");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate interview questions.");
    } finally {
      setStarting(false);
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setRecording(false);
      const handle = recorderRef.current;
      recorderRef.current = null;
      if (!handle) return;

      const blob = await handle.stop();
      if (!geminiKey) {
        setError(
          "Audio recorded, but transcription requires a Gemini BYOK key. Type your response below or add a key."
        );
        return;
      }
      if (blob.size > 4 * 1024 * 1024) {
        setError("Recording exceeds 4 MB limit. Record a shorter answer or type it below.");
        return;
      }
      setTranscribing(true);
      setError(null);
      try {
        const fd = new FormData();
        fd.append("audio", blob, "answer.webm");
        const res = await apiRequest<{ transcript: string }>("/api/v1/interview/transcribe", {
          method: "POST",
          formData: fd,
          geminiKey,
        });
        if (currQ && res.transcript) {
          setAnswers((prev) => ({
            ...prev,
            [currQ.id]: prev[currQ.id] ? `${prev[currQ.id]}\n${res.transcript}` : res.transcript,
          }));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Audio transcription failed.");
      } finally {
        setTranscribing(false);
      }
      return;
    }

    setError(null);
    try {
      const handle = await startAudioRecording(24);
      recorderRef.current = handle;
      setRecording(true);

      const tick = () => {
        if (!recorderRef.current) return;
        setAudioLevels(recorderRef.current.getLevels());
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setError("Microphone access denied or unavailable in this browser.");
    }
  };

  const handleEvaluate = async () => {
    if (!currQ) return;
    if (!currAnswer.trim()) {
      setError("Enter or record an answer before submitting.");
      return;
    }
    setEvaluating(true);
    setError(null);
    try {
      const res = await apiRequest<{
        evaluation: InterviewEvaluation;
        follow_up: FollowUpProbe | null;
      }>("/api/v1/interview/evaluate", {
        method: "POST",
        body: {
          question_obj: currQ,
          candidate_answer: currAnswer,
          role,
          company_style: companyStyle,
          engine,
          include_follow_up: true,
        },
        geminiKey: engine === "gemini" ? geminiKey : undefined,
      });
      setEvals((prev) => ({ ...prev, [currQ.id]: res.evaluation }));
      setFollowUps((prev) => ({ ...prev, [currQ.id]: res.follow_up }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evaluation failed.");
    } finally {
      setEvaluating(false);
    }
  };

  const handleFinishSession = async () => {
    const evalList = Object.values(evals);
    if (!evalList.length) {
      setPhase("setup");
      return;
    }
    setEvaluating(true);
    setError(null);
    try {
      const summary = await apiRequest<InterviewSession>("/api/v1/interview/summarize", {
        method: "POST",
        body: { evaluations: evalList, role, company_style: companyStyle },
      });
      setSession(summary);
      setModuleData("interview", {
        session: summary,
        evaluations: evalList,
        role,
        style: companyStyle,
      });
      setPhase("summary");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to summarize session.");
    } finally {
      setEvaluating(false);
    }
  };

  const handleExportPdf = async () => {
    if (!session) return;
    setExporting(true);
    setError(null);
    try {
      await apiDownloadBlob(
        "/api/v1/interview/export/pdf",
        { method: "POST", body: { session } },
        `DevPilot_Interview_${role.replace(/\W+/g, "_")}.pdf`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF export failed.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <MotionSection className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-emerald-brand">
            03 · Distraction-free interview room
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-[-0.025em] text-ink-primary sm:text-3xl">
            AI Mock Interview
          </h1>
          <p className="mt-1.5 max-w-[60ch] text-sm text-ink-muted">
            Resume-tailored technical &amp; behavioral loops, low-bitrate webm/opus recording,
            expectation-matched rubrics, and adaptive follow-up probing.
          </p>
        </div>

        {phase === "active" && (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={recording ? "critical" : "teal"} dot>
              {recording ? "Mic Recording" : transcribing ? "Transcribing" : "Mic Ready"}
            </StatusBadge>
            <StatusBadge tone="neutral">{formattedElapsed}</StatusBadge>
            <Button variant="secondary" size="sm" onClick={() => void handleFinishSession()}>
              End &amp; Score Session
            </Button>
          </div>
        )}
        {phase === "summary" && session && (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleExportPdf()}
              disabled={exporting}
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? "Exporting..." : "Export PDF"}
            </Button>
            <Button variant="primary" size="sm" onClick={() => setPhase("setup")}>
              <RotateCcw className="h-3.5 w-3.5" />
              New Loop
            </Button>
          </div>
        )}
      </div>

      {/* Engine Capability & Demo Mode Bar */}
      <EngineCapabilityBanner
        offlineLabel="text answers & expectation-matched rubric grading"
        geminiUpgradeLabel="spoken audio transcription & richer feedback"
        geminiRequired
        isDemoActive={Boolean(
          savedInterview?._isDemo ||
            ((session as (InterviewSession & { _isDemo?: boolean }) | null)?._isDemo && phase === "summary")
        )}
        onLoadDemo={() => {
          setError(null);
          setSession(DEMO_INTERVIEW_SESSION);
          setModuleData("interview", { session: DEMO_INTERVIEW_SESSION, _isDemo: true });
          setPhase("summary");
        }}
        onExitDemo={() => {
          setSession(null);
          setModuleData("interview", null);
          setPhase("setup");
        }}
        demoLabel="View Demo Scorecard"
      />

      {error && (
        <div className="flex items-center gap-2 rounded-control border border-status-critical/30 bg-status-critical-bg px-3 py-2 text-xs text-status-critical">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* SETUP VIEW */}
      {phase === "setup" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Panel shimmer={starting} className="space-y-4 p-5 lg:col-span-6">
            <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
              1. Loop Configuration
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-ink-subtle">
                Target Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="h-9 w-full rounded-control border border-line bg-inset px-3 text-xs text-ink-primary outline-none focus:border-cobalt"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-ink-subtle">
                Company Style
              </label>
              <select
                value={companyStyle}
                onChange={(e) => setCompanyStyle(e.target.value)}
                className="h-9 w-full rounded-control border border-line bg-inset px-3 text-xs text-ink-primary outline-none focus:border-cobalt"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-ink-subtle">
                Question Mix
              </label>
              <div className="space-y-1.5">
                {FOCUS_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFocus(opt)}
                    className={cn(
                      "w-full rounded-control border px-3 py-2 text-left text-xs transition-colors",
                      focus === opt
                        ? "border-cobalt/40 bg-cobalt-muted text-ink-primary"
                        : "border-line bg-inset text-ink-muted hover:border-line-strong"
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
              <div>
                <div className="font-mono text-[10px] uppercase text-ink-subtle">
                  Question Count: {numQ}
                </div>
                <input
                  type="range"
                  min={2}
                  max={5}
                  value={numQ}
                  onChange={(e) => setNumQ(Number(e.target.value))}
                  className="mt-1 accent-[#E06D53]"
                />
              </div>
              <div className="flex items-center gap-1 rounded-control border border-line bg-inset p-1">
                <button
                  type="button"
                  onClick={() => setEngine("hf")}
                  className={cn(
                    "rounded px-2.5 py-1 font-mono text-[11px]",
                    engine === "hf" ? "bg-cobalt-muted text-cobalt" : "text-ink-subtle"
                  )}
                >
                  Deterministic
                </button>
                <button
                  type="button"
                  onClick={() => setEngine("gemini")}
                  className={cn(
                    "rounded px-2.5 py-1 font-mono text-[11px]",
                    engine === "gemini" ? "bg-teal-muted text-teal" : "text-ink-subtle"
                  )}
                >
                  Gemini {geminiKey ? "●" : ""}
                </button>
              </div>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => void handleStart()}
              disabled={starting}
            >
              {starting ? "Generating Interview Loop..." : "Enter Cockpit Focus Mode"}
            </Button>
          </Panel>

          <Panel className="flex flex-col p-5 lg:col-span-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                2. Resume Context
              </span>
              {cachedResume?.filename && (
                <StatusBadge tone="teal">Preloaded: {cachedResume.filename}</StatusBadge>
              )}
            </div>
            <label className="mb-3 flex cursor-pointer items-center justify-center gap-2 rounded-control border border-dashed border-line-strong bg-inset px-3 py-3 text-xs text-ink-muted hover:border-cobalt/60 hover:text-ink-primary">
              <UploadCloud className="h-4 w-4 text-cobalt" />
              <span>{uploadingResume ? "Parsing resume..." : "Upload PDF, DOCX, or TXT directly"}</span>
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={(e) => void handleResumeUpload(e.target.files?.[0])}
              />
            </label>
            <textarea
              value={contextText}
              onChange={(e) => setContextText(e.target.value)}
              placeholder="Paste skills, tech stack (.NET, C++, Next.js, FastAPI, PostgreSQL), and recent projects to tailor interview questions..."
              className="min-h-[220px] flex-1 rounded-control border border-line bg-inset p-3 text-xs leading-relaxed text-ink-primary outline-none focus:border-cobalt"
            />
          </Panel>
        </div>
      )}

      {/* ACTIVE COCKPIT FOCUS MODE */}
      {phase === "active" && currQ && (
        <div className="space-y-4">
          {/* Progress */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted tabular-nums">
              <span>
                QUESTION {qIdx + 1} / {questions.length}
              </span>
              <span>{Object.keys(evals).length} EVALUATED</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-line-subtle">
              <div
                className="h-full bg-cobalt transition-all duration-300"
                style={{ width: `${((qIdx + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Main Stage */}
            <div className="space-y-4 lg:col-span-8">
              <Panel shimmer={evaluating || transcribing} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge tone="cobalt">{currQ.category}</StatusBadge>
                  {currEval && (
                    <StatusBadge
                      tone={
                        currEval.overall_score >= 75
                          ? "strong"
                          : currEval.overall_score >= 50
                            ? "warn"
                            : "critical"
                      }
                      dot
                    >
                      Scored {currEval.overall_score}/100
                    </StatusBadge>
                  )}
                </div>
                <h2 className="mt-3 font-display text-lg font-semibold leading-snug text-ink-primary">
                  {currQ.question}
                </h2>
                {currQ.context_reason && (
                  <p className="mt-2 text-xs text-ink-muted">{currQ.context_reason}</p>
                )}

                <div className="mt-4 border-t border-line-subtle pt-3">
                  <button
                    type="button"
                    onClick={() => setShowExpectations((v) => !v)}
                    className="flex items-center gap-1 font-mono text-[11px] text-ink-subtle hover:text-ink-primary"
                  >
                    {showExpectations ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    Expectations & Framework
                  </button>
                  {showExpectations && (
                    <div className="mt-2 space-y-2 rounded-control border border-line bg-inset p-3 text-xs text-ink-muted">
                      {currQ.suggested_framework && (
                        <div className="font-mono text-[11px] text-teal">
                          Framework: {currQ.suggested_framework}
                        </div>
                      )}
                      <ul className="list-disc space-y-1 pl-4">
                        {(currQ.key_expectations || []).map((exp, i) => (
                          <li key={i}>{exp}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </Panel>

              {/* Audio + Transcript Bay */}
              <Panel className="space-y-3 p-5">
                <div className="flex items-center gap-3">
                  <Button
                    variant={recording ? "danger" : "secondary"}
                    size="sm"
                    onClick={() => void toggleRecording()}
                    disabled={transcribing}
                  >
                    {recording ? (
                      <>
                        <Square className="h-3.5 w-3.5" /> Stop & Transcribe
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5" /> Record Audio
                      </>
                    )}
                  </Button>
                  <AudioWaveform levels={audioLevels} active={recording} />
                </div>

                <textarea
                  value={currAnswer}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [currQ.id]: e.target.value }))
                  }
                  placeholder={
                    transcribing
                      ? "Transcribing webm/opus audio..."
                      : "Structure your answer clearly: problem/constraints, technical design or STAR actions, trade-offs, and concrete metrics..."
                  }
                  className="h-44 w-full rounded-control border border-line bg-inset p-3 text-sm leading-relaxed text-ink-primary outline-none focus:border-cobalt"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-ink-subtle tabular-nums">
                    <span>{liveMetrics.words} words</span>
                    <span>·</span>
                    <span
                      className={
                        liveMetrics.fillers > 2 ? "text-status-warn" : "text-ink-subtle"
                      }
                    >
                      {liveMetrics.fillers} fillers
                    </span>
                    <span className="hidden sm:inline">· webm/opus 32 kbps</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void handleEvaluate()}
                      disabled={evaluating || transcribing}
                    >
                      {evaluating ? "Grading..." : "Submit & Grade"}
                    </Button>
                    {qIdx < questions.length - 1 ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setQIdx((i) => i + 1);
                          setShowExpectations(false);
                        }}
                      >
                        Next →
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleFinishSession()}
                      >
                        Scorecard →
                      </Button>
                    )}
                  </div>
                </div>
              </Panel>
            </div>

            {/* Contextual Rubric & Adaptive Follow-Up Rail */}
            <div className="space-y-4 lg:col-span-4">
              <Panel className="p-4">
                <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                  Rubric Progress
                </div>
                {!currEval ? (
                  <p className="text-xs text-ink-muted">
                    Submit your answer to view 4-dimension scoring, matched concepts, and an
                    adaptive follow-up probe.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-2xl font-semibold text-ink-primary tabular-nums">
                        {currEval.overall_score}
                        <span className="text-xs text-ink-subtle">/100</span>
                      </span>
                      <StatusBadge tone="cobalt">{currEval.verdict}</StatusBadge>
                    </div>

                    <div className="space-y-2">
                      {[
                        ["Technical Depth", currEval.dimension_scores.technical_depth],
                        ["Structure / STAR", currEval.dimension_scores.structure],
                        ["Communication", currEval.dimension_scores.communication],
                        ["Tradeoffs & Metrics", currEval.dimension_scores.tradeoffs_metrics],
                      ].map(([label, val]) => (
                        <div key={String(label)}>
                          <div className="mb-1 flex justify-between text-[11px]">
                            <span className="text-ink-muted">{label}</span>
                            <span className="font-mono text-ink-primary tabular-nums">
                              {val}/25
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-line-subtle">
                            <div
                              className="h-full rounded-full bg-cobalt"
                              style={{ width: `${(Number(val) / 25) * 100}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {currEval.matched_expectations && currEval.matched_expectations.length > 0 && (
                      <div>
                        <div className="mb-1 font-mono text-[10px] uppercase text-status-strong">
                          Matched Concepts
                        </div>
                        <ul className="space-y-1 text-[11px] text-ink-muted">
                          {currEval.matched_expectations.map((m, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-status-strong" />
                              <span>{m}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {currEval.missing_expectations && currEval.missing_expectations.length > 0 && (
                      <div>
                        <div className="mb-1 font-mono text-[10px] uppercase text-status-critical">
                          Missed Concepts
                        </div>
                        <ul className="space-y-1 text-[11px] text-ink-muted">
                          {currEval.missing_expectations.map((m, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <XCircle className="mt-0.5 h-3 w-3 shrink-0 text-status-critical" />
                              <span>{m}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </Panel>

              {currFollowUp && (
                <Panel className="border-emerald-brand/30 p-4">
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-emerald-brand">
                    Adaptive Follow-Up Probe
                  </div>
                  <p className="text-xs font-medium leading-relaxed text-ink-primary">
                    {currFollowUp.follow_up_question}
                  </p>
                  <div className="mt-2 font-mono text-[10px] text-ink-subtle">
                    Target gap: {currFollowUp.target_gap}
                  </div>
                  {currFollowUp.hint && (
                    <p className="mt-1.5 text-[11px] text-ink-muted">{currFollowUp.hint}</p>
                  )}
                </Panel>
              )}

              {currEval?.ideal_answer && (
                <Panel className="p-4">
                  <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                    Model Answer Reference
                  </div>
                  <p className="text-[11px] leading-relaxed text-ink-muted">
                    {currEval.ideal_answer}
                  </p>
                </Panel>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUMMARY SCORECARD */}
      {phase === "summary" && session && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Panel className="flex flex-col items-center justify-center p-5 lg:col-span-4">
              <RadialGauge value={session.total_score} label="INTERVIEW / 100" height={195} />
              <StatusBadge tone={session.total_score >= 70 ? "strong" : "warn"}>
                {session.grade}
              </StatusBadge>
              <p className="mt-2 text-center font-mono text-[11px] text-ink-subtle">
                {session.questions_completed} questions · {session.role}
              </p>
            </Panel>

            <Panel className="p-5 lg:col-span-8">
              <p className="text-sm leading-relaxed text-ink-primary">{session.verdict}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Object.values(session.dimensions).map((d) => (
                  <div key={d.label} className="rounded-control border border-line bg-inset p-3">
                    <div className="font-mono text-[10px] uppercase text-ink-subtle">{d.label}</div>
                    <div className="mt-1 font-mono text-xl font-semibold text-ink-primary tabular-nums">
                      {d.score}
                      <span className="text-xs text-ink-subtle">/{d.max}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-line pt-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1 font-mono text-[10px] uppercase text-status-strong">
                    Strengths
                  </div>
                  <ul className="space-y-1 text-xs text-ink-muted">
                    {session.all_strengths.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="mb-1 font-mono text-[10px] uppercase text-status-critical">
                    Improvements
                  </div>
                  <ul className="space-y-1 text-xs text-ink-muted">
                    {session.all_improvements.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </Panel>
          </div>

          <div className="space-y-3">
            {session.evaluations.map((ev, i) => (
              <Panel key={`${ev.question_id}-${i}`} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-ink-primary">
                    Q{i + 1}: {ev.question}
                  </span>
                  <StatusBadge
                    tone={
                      ev.overall_score >= 75
                        ? "strong"
                        : ev.overall_score >= 50
                          ? "warn"
                          : "critical"
                    }
                  >
                    {ev.overall_score}/100 · {ev.verdict}
                  </StatusBadge>
                </div>
                <p className="mt-2 rounded-control border border-line-subtle bg-inset p-3 text-xs text-ink-muted">
                  {ev.candidate_answer}
                </p>
                {ev.ideal_answer && (
                  <p className="mt-2 text-xs leading-relaxed text-ink-subtle">
                    <span className="font-mono text-teal">Model Answer:</span> {ev.ideal_answer}
                  </p>
                )}
              </Panel>
            ))}
          </div>
        </div>
      )}
    </MotionSection>
  );
}
