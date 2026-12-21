"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn } from "@/lib/cn";

export interface BulletAuditItem {
  bullet: string;
  score: number;
  grade: "Strong" | "Moderate" | "Weak" | string;
  has_action_verb: boolean;
  has_tech: boolean;
  has_scope: boolean;
  has_metric: boolean;
  matched_skills: string[];
  fix_hint: string;
}

export interface EnhancedBulletItem {
  original: string;
  enhanced: string;
  rule_enhanced?: string;
  ai_suggestion?: string | null;
  has_metric: boolean;
  explanation?: string;
  mode_used?: string;
}

function normalizeText(text: string): string {
  return text.replace(/^[•\-\*\u2022\u25cf\u25e6\u25aa\u25ab\u2192>\s]+/, "").trim().toLowerCase();
}

export function BulletDiffPane({
  enhancedBullets,
  bulletAudits,
}: {
  enhancedBullets: EnhancedBulletItem[];
  bulletAudits: BulletAuditItem[];
}) {
  const [filter, setFilter] = useState<"All" | "Weak" | "Moderate" | "Strong">("All");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const auditMap = new Map<string, BulletAuditItem>();
  bulletAudits.forEach((a) => auditMap.set(normalizeText(a.bullet), a));

  const rows = enhancedBullets.map((item, idx) => {
    const audit = auditMap.get(normalizeText(item.original)) || bulletAudits[idx];
    return { item, audit, idx };
  });

  const filtered = rows.filter(({ audit }) => {
    if (filter === "All") return true;
    return audit?.grade === filter;
  });

  const counts = {
    All: rows.length,
    Weak: rows.filter((r) => r.audit?.grade === "Weak").length,
    Moderate: rows.filter((r) => r.audit?.grade === "Moderate").length,
    Strong: rows.filter((r) => r.audit?.grade === "Strong").length,
  };

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-control border border-line bg-inset p-1">
          {(["All", "Weak", "Moderate", "Strong"] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setFilter(tier)}
              className={cn(
                "rounded px-2.5 py-1 font-mono text-[11px] transition-colors tabular-nums",
                filter === tier
                  ? "bg-emerald-muted text-emerald-brand"
                  : "text-ink-subtle hover:text-ink-primary"
              )}
            >
              {tier} ({counts[tier]})
            </button>
          ))}
        </div>
        <span className="font-mono text-[11px] text-ink-subtle">
          Zero invented percentages — placeholders mark missing metrics
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-panel border border-line bg-surface p-8 text-center text-xs text-ink-muted">
          No bullets match the <span className="font-mono text-ink-primary">{filter}</span> filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(({ item, audit, idx }) => {
            const gradeTone =
              audit?.grade === "Strong"
                ? "strong"
                : audit?.grade === "Moderate"
                  ? "warn"
                  : "critical";
            return (
              <div
                key={idx}
                className="overflow-hidden rounded-panel border border-line bg-surface"
              >
                <div className="grid grid-cols-1 divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
                  {/* Original */}
                  <div className="p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                        Original Bullet #{idx + 1}
                      </span>
                      {audit && (
                        <StatusBadge tone={gradeTone} dot>
                          {audit.grade} · {audit.score}/100
                        </StatusBadge>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-ink-muted">{item.original}</p>
                  </div>

                  {/* Enhanced */}
                  <div className="bg-inset/60 p-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-teal">
                        Suggested Rewrite ({item.mode_used || "rule_based"})
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(item.enhanced, idx)}
                        className="inline-flex items-center gap-1 rounded border border-line bg-elevated px-2 py-0.5 font-mono text-[10px] text-ink-muted hover:border-line-strong hover:text-ink-primary"
                      >
                        {copiedIdx === idx ? (
                          <>
                            <Check className="h-3 w-3 text-status-strong" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-sm font-medium leading-relaxed text-ink-primary">
                      {item.enhanced}
                    </p>
                  </div>
                </div>

                {/* Anatomy Tags */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {audit && (
                      <>
                        <StatusBadge tone={audit.has_action_verb ? "strong" : "critical"}>
                          Action
                        </StatusBadge>
                        <StatusBadge tone={audit.has_tech ? "strong" : "warn"}>
                          Tech
                        </StatusBadge>
                        <StatusBadge tone={audit.has_scope ? "strong" : "warn"}>
                          Scope
                        </StatusBadge>
                        <StatusBadge tone={audit.has_metric ? "strong" : "critical"}>
                          Metric
                        </StatusBadge>
                      </>
                    )}
                    {!item.has_metric && !audit && (
                      <StatusBadge tone="warn">Needs Metric</StatusBadge>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-ink-subtle">
                    {audit?.fix_hint || item.explanation}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
