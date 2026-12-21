"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ArrowRight } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/lib/cn";

type SpecimenId = "resume" | "github" | "interview" | "ast";

const TABS: Array<{ id: SpecimenId; index: string; label: string }> = [
  { id: "resume", index: "01", label: "Resume Diff" },
  { id: "github", index: "02", label: "Repo Inspection" },
  { id: "interview", index: "03", label: "Interview Rubric" },
  { id: "ast", index: "04", label: "Python AST Trace" },
];

export function LandingHeroSpecimen() {
  const [active, setActive] = useState<SpecimenId>("resume");

  return (
    <div className="overflow-hidden rounded-panel border border-line bg-surface shadow-console">
      {/* Console Window Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sidebar px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#263442]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#263442]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#263442]" />
          </div>
          <div className="flex items-center gap-1 overflow-x-auto" role="tablist">
            {TABS.map((t) => {
              const isActive = t.id === active;
              return (
                <button
                  key={t.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActive(t.id)}
                  className={cn(
                    "relative whitespace-nowrap rounded-control px-3 py-1.5 text-xs font-medium transition-colors",
                    isActive ? "text-ink-primary" : "text-ink-subtle hover:text-ink-primary"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="hero-specimen-pill"
                      transition={{ type: "spring", stiffness: 480, damping: 38 }}
                      className="absolute inset-0 rounded-control border border-line bg-elevated"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <span className="font-mono text-[10px] text-emerald-brand">{t.index}</span>
                    <span>{t.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <span className="hidden font-mono text-[10px] text-ink-subtle md:inline">
          Specimen preview · Illustrative output
        </span>
      </div>

      {/* Specimen Body */}
      <div className="min-h-[256px] p-5 sm:p-7">
        <AnimatePresence mode="wait">
          {active === "resume" && (
            <motion.div
              key="resume"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="grid grid-cols-1 gap-5 md:grid-cols-2"
            >
              <div className="rounded-control border border-line bg-canvas p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
                    Original Bullet
                  </span>
                  <StatusBadge tone="critical">Weak · 20/100</StatusBadge>
                </div>
                <p className="text-sm leading-relaxed text-ink-muted">
                  Worked on a React dashboard for student attendance and helped connect REST APIs
                  to the backend database.
                </p>
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  <StatusBadge tone="critical">Weak verb</StatusBadge>
                  <StatusBadge tone="strong">Tech detected</StatusBadge>
                  <StatusBadge tone="critical">No metric</StatusBadge>
                </div>
              </div>

              <div className="rounded-control border border-emerald-brand/30 bg-elevated/60 p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-emerald-brand">
                    Grounded Rewrite
                  </span>
                  <StatusBadge tone="teal">Honest Mode</StatusBadge>
                </div>
                <p className="text-sm font-medium leading-relaxed text-ink-primary">
                  Engineered a React attendance dashboard integrated with REST APIs and backend
                  persistence{" "}
                  <span className="rounded bg-emerald-muted px-1 py-0.5 font-mono text-[11px] text-emerald-brand">
                    [add measured impact: %, ms, or users]
                  </span>
                  .
                </p>
                <p className="mt-3 text-[11px] text-ink-subtle">
                  Never invents fake percentages when your original bullet contains no measured
                  number.
                </p>
              </div>
            </motion.div>
          )}

          {active === "github" && (
            <motion.div
              key="github"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="space-y-3"
            >
              {[
                {
                  name: "DevPilot_AI",
                  lang: "Python",
                  commits: "33 exact (Link header)",
                  tests: true,
                  ci: false,
                  manifest: true,
                  readme: 100,
                  health: 91,
                },
                {
                  name: "algoVizZZ",
                  lang: "JavaScript",
                  commits: "14 exact (19d span)",
                  tests: false,
                  ci: false,
                  manifest: true,
                  readme: 68,
                  health: 64,
                },
              ].map((r) => (
                <div
                  key={r.name}
                  className="flex flex-col justify-between gap-3 rounded-control border border-line bg-canvas p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-sm font-semibold text-ink-primary">
                        {r.name}
                      </span>
                      <span className="rounded-badge border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-blue-brand">
                        {r.lang}
                      </span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      <StatusBadge tone={r.tests ? "strong" : "critical"}>
                        {r.tests ? "Tests" : "No tests"}
                      </StatusBadge>
                      <StatusBadge tone={r.ci ? "strong" : "critical"}>
                        {r.ci ? "CI/CD" : "No CI"}
                      </StatusBadge>
                      <StatusBadge tone="strong">Manifest</StatusBadge>
                      <StatusBadge tone="neutral">README {r.readme}/100</StatusBadge>
                      <StatusBadge tone="cobalt">{r.commits}</StatusBadge>
                    </div>
                  </div>
                  <div className="shrink-0 font-mono text-xl font-semibold text-emerald-brand tabular-nums sm:text-right">
                    {r.health}
                    <span className="text-xs font-normal text-ink-subtle">/100</span>
                  </div>
                </div>
              ))}
              <p className="pt-1 text-[11px] text-ink-subtle">
                Every critique binds strictly to the repository&apos;s verified primary language and
                file-tree signals.
              </p>
            </motion.div>
          )}

          {active === "interview" && (
            <motion.div
              key="interview"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="grid grid-cols-1 gap-5 md:grid-cols-12"
            >
              <div className="space-y-3 md:col-span-7">
                <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-blue-brand">
                  Backend Systems · Expectation Rubric
                </div>
                <p className="font-display text-xl font-medium leading-snug text-ink-primary">
                  Your PostgreSQL primary hits write saturation during peak load. How do you
                  diagnose and stabilize it?
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <StatusBadge tone="strong">
                    <Check className="h-3 w-3" /> EXPLAIN ANALYZE
                  </StatusBadge>
                  <StatusBadge tone="strong">
                    <Check className="h-3 w-3" /> Async queue offload
                  </StatusBadge>
                  <StatusBadge tone="critical">Missing: Backpressure &amp; metrics</StatusBadge>
                </div>
              </div>
              <div className="rounded-control border border-blue-brand/30 bg-blue-muted p-4 md:col-span-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-blue-brand">
                  Adaptive Follow-Up Probe
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-primary">
                  You mentioned offloading writes to a queue — what failure mode occurs if consumers
                  lag behind peak traffic, and which p95 metric tells you to shed load?
                </p>
                <div className="mt-3 flex items-center gap-1 font-mono text-[10px] text-ink-muted">
                  <span>Targets missed concept directly</span>
                  <ArrowRight className="h-3 w-3" />
                </div>
              </div>
            </motion.div>
          )}

          {active === "ast" && (
            <motion.div
              key="ast"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="grid grid-cols-1 gap-5 md:grid-cols-12"
            >
              <div className="overflow-hidden rounded-control border border-line bg-canvas md:col-span-7">
                <div className="flex items-center justify-between border-b border-line bg-sidebar px-3.5 py-1.5 font-mono text-[10px] text-ink-subtle">
                  <span>binary_search.py</span>
                  <span className="text-emerald-brand">Python 3 AST</span>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-ink-primary">
{`def search(nums, target):
    left, right = 0, len(nums) - 1
    while left <= right:
        mid = (left + right) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`}
                </pre>
              </div>
              <div className="flex flex-col justify-between gap-3 md:col-span-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-control border border-line bg-canvas p-3.5">
                    <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
                      Time
                    </div>
                    <div className="mt-1 font-mono text-xl font-semibold text-status-strong tabular-nums">
                      O(log N)
                    </div>
                  </div>
                  <div className="rounded-control border border-line bg-canvas p-3.5">
                    <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
                      Space
                    </div>
                    <div className="mt-1 font-mono text-xl font-semibold text-ink-primary tabular-nums">
                      O(1)
                    </div>
                  </div>
                </div>
                <div className="rounded-control border border-line bg-canvas p-3.5 text-xs leading-relaxed text-ink-muted">
                  Parsed via Python{" "}
                  <code className="font-mono text-emerald-brand">ast.NodeVisitor</code>: detects
                  search-space halving inside <code className="font-mono text-ink-primary">while</code>{" "}
                  loop, zero nested scans, and zero anti-patterns.
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
