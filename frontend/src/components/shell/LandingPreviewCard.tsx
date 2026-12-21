"use client";

import React, { useState } from "react";
import { RadarDiagnostic } from "@/components/charts/RadarDiagnostic";
import { StatusBadge } from "@/components/ui/StatusBadge";

const PRESETS = {
  tier1: {
    label: "Tier-1 bar",
    ers: 84,
    values: [88, 79, 82, 87],
    benchmarks: [80, 75, 80, 85],
  },
  mid: {
    label: "Mid-sprint",
    ers: 68,
    values: [78, 62, 64, 68],
    benchmarks: [80, 75, 80, 85],
  },
} as const;

export function LandingPreviewCard() {
  const [preset, setPreset] = useState<keyof typeof PRESETS>("tier1");
  const active = PRESETS[preset];

  return (
    <div className="rounded-panel border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between gap-2 border-b border-line pb-3.5">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
            Unified ERS Radar Preview
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-semibold text-emerald-brand tabular-nums">
              {active.ers}
            </span>
            <span className="font-mono text-xs text-ink-subtle">/100</span>
          </div>
        </div>
        <div className="flex items-center gap-1 rounded-control border border-line bg-canvas p-0.5">
          {(Object.keys(PRESETS) as Array<keyof typeof PRESETS>).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPreset(key)}
              className={`rounded px-2.5 py-1 font-mono text-[10px] transition-colors ${
                preset === key
                  ? "bg-elevated text-emerald-brand"
                  : "text-ink-subtle hover:text-ink-primary"
              }`}
            >
              {PRESETS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <RadarDiagnostic
          indicators={[
            { name: "Resume" },
            { name: "GitHub" },
            { name: "Interview" },
            { name: "LeetCode" },
          ]}
          candidateValues={[...active.values]}
          benchmarkValues={[...active.benchmarks]}
          candidateName="Preview"
          benchmarkName="Tier-1 target"
          height={260}
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-3">
        <StatusBadge tone="baseline">Illustrative preview only</StatusBadge>
        <span className="font-mono text-[10px] text-ink-subtle">
          Starts empty for real accounts
        </span>
      </div>
    </div>
  );
}
