"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ArrowRight } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/lib/cn";

type SpecimenId = "resume" | "github" | "interview" | "ast";

const TABS: Array<{ id: SpecimenId; index: string; label: string }> = [
  { id: "resume", index: "01", label: "Resume Diff" },
  { id: "github", index: "02", label: "Repo Audit" },
  { id: "interview", index: "03", label: "Interview" },
  { id: "ast", index: "04", label: "AST Trace" },
];

export function LandingHeroSpecimen({ compact = false }: { compact?: boolean }) {
  const [active, setActive] = useState<SpecimenId>("resume");

  return (
    <div className="overflow-hidden rounded-panel border border-line bg-surface shadow-console">
      {/* Console Window Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sidebar px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
          </div>
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto" role="tablist" aria-label="Product preview tabs">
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
                    "relative whitespace-nowrap rounded-control px-2.5 py-1.5 text-xs font-medium transition-colors",
                    isActive ? "text-ink-primary" : "text-ink-subtle hover:text-ink-primary"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId={compact ? "hero-compact-pill" : "hero-specimen-pill"}
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-control border border-line bg-elevated"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <span className="font-mono text-[10px] text-sage">{t.index}</span>
                    <span>{t.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        {!compact && (
          <span className="hidden font-mono text-[10px] text-ink-subtle md:inline">
            Illustrative output
          </span>
        )}
      </div>

      {/* Specimen Body */}
      <div className={cn(compact ? "min-h-[280px] p-4 sm:p-5" : "min-h-[260px] p-5 sm:p-7")}>
        <AnimatePresence mode="wait">
          {active === "resume" && (
            <motion.div
              key="resume"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className={cn("grid grid-cols-1 gap-4", !compact && "md:grid-cols-2")}
            >
              <div className="rounded-control border border-line bg-canvas p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
                    Original Bullet
                  </span>
                  <StatusBadge tone="critical">Weak · 20/100</StatusBadge>
                </div>
                <p className="text-xs leading-relaxed text-ink-muted sm:text-sm">
                  Worked on a React dashboard for student attendance and helped connect REST APIs
                  to the backend database.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <StatusBadge tone="critical">Weak verb</StatusBadge>
                  <StatusBadge tone="strong">Tech</StatusBadge>
                  <StatusBadge tone="critical">No metric</StatusBadge>
                </div>
              </div>

              <div className="rounded-control border border-sage/30 bg-elevated/60 p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-sage">
                    Grounded Rewrite
                  </span>
                  <StatusBadge tone="teal">Honest Mode</StatusBadge>
                </div>
                <p className="text-xs font-medium leading-relaxed text-ink-primary sm:text-sm">
                  Engineered a React attendance dashboard integrated with REST APIs and backend
                  persistence{" "}
                  <span className="rounded bg-sage-muted px-1 py-0.5 font-mono text-[11px] text-sage">
                    [add measured impact]
                  </span>
                  .
                </p>
                <p className="mt-2.5 text-[11px] text-ink-subtle">
                  Flags missing metrics honestly instead of inventing numbers.
                </p>
              </div>
            </motion.div>
          )}

          {active === "github" && (
            <motion.div
              key="github"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-3"
            >
              {[
                {
                  name: "DevPilot_AI",
                  lang: "Python",
                  commits: "33 exact (Link header)",
                  tests: true,
                  ci: false,
                  readme: 100,
                  health: 91,
                },
                {
                  name: "algoVizZZ",
                  lang: "JavaScript",
                  commits: "14 exact (19d span)",
                  tests: false,
                  ci: false,
                  readme: 68,
                  health: 64,
                },
              ].map((r) => (
                <div
                  key={r.name}
                  className="flex flex-col justify-between gap-3 rounded-control border border-line bg-canvas p-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-ink-primary">
                        {r.name}
                      </span>
                      <span className="rounded-badge border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ice">
                        {r.lang}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <StatusBadge tone={r.tests ? "strong" : "critical"}>
                        {r.tests ? "Tests" : "No tests"}
                      </StatusBadge>
                      <StatusBadge tone={r.ci ? "strong" : "critical"}>
                        {r.ci ? "CI/CD" : "No CI"}
                      </StatusBadge>
                      <StatusBadge tone="neutral">README {r.readme}</StatusBadge>
                      <StatusBadge tone="cobalt">{r.commits}</StatusBadge>
                    </div>
                  </div>
                  <div className="shrink-0 font-mono text-xl font-semibold text-sage tabular-nums sm:text-right">
                    {r.health}
                    <span className="text-xs font-normal text-ink-subtle">/100</span>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {active === "interview" && (
            <motion.div
              key="interview"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-4"
            >
              <div className="space-y-2.5">
                <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-ice">
                  Backend Systems · Expectation Rubric
                </div>
                <p className="font-display text-lg font-medium leading-snug text-ink-primary">
                  Your PostgreSQL primary hits write saturation at peak load. How do you diagnose
                  and stabilize it?
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <StatusBadge tone="strong">
                    <Check className="h-3 w-3" /> EXPLAIN ANALYZE
                  </StatusBadge>
                  <StatusBadge tone="strong">
                    <Check className="h-3 w-3" /> Async queue offload
                  </StatusBadge>
                  <StatusBadge tone="critical">Missing: Backpressure</StatusBadge>
                </div>
              </div>
              <div className="rounded-control border border-ice/25 bg-ice-muted p-3.5">
                <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-ice">
                  Adaptive Follow-Up Probe
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-primary">
                  If consumers lag behind peak write traffic, what failure mode surfaces first and
                  which p95 metric triggers load shedding?
                </p>
                <div className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] text-ink-muted">
                  <span>Targets missed concept directly</span>
                  <ArrowRight className="h-3 w-3" />
                </div>
              </div>
            </motion.div>
          )}

          {active === "ast" && (
            <motion.div
              key="ast"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-3"
            >
              <div className="overflow-hidden rounded-control border border-line bg-codebg">
                <div className="flex items-center justify-between border-b border-line bg-sidebar px-3.5 py-1.5 font-mono text-[10px] text-ink-subtle">
                  <span>binary_search.py</span>
                  <span className="text-sage">Python 3 AST</span>
                </div>
                <pre className="overflow-x-auto p-3.5 font-mono text-[11px] leading-relaxed text-ink-primary sm:text-xs">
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
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-control border border-line bg-canvas p-3">
                  <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
                    Time Complexity
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-semibold text-status-strong tabular-nums">
                    O(log N)
                  </div>
                </div>
                <div className="rounded-control border border-line bg-canvas p-3">
                  <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
                    Space Complexity
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-semibold text-ice tabular-nums">
                    O(1)
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
