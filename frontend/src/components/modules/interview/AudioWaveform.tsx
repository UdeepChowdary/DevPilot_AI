"use client";

import React from "react";
import { cn } from "@/lib/cn";

export function AudioWaveform({
  levels,
  active,
}: {
  levels: number[];
  active: boolean;
}) {
  const bars = levels.length ? levels : Array(24).fill(0.08);
  return (
    <div
      className={cn(
        "flex h-10 flex-1 items-center gap-[3px] rounded-control border px-3",
        active ? "border-emerald-brand/40 bg-emerald-muted/60" : "border-line bg-canvas"
      )}
      aria-label="Audio frequency meter"
    >
      {bars.map((level, idx) => (
        <span
          key={idx}
          className={cn(
            "flex-1 rounded-sm transition-[height] duration-75",
            active ? "bg-gradient-to-t from-blue-brand to-emerald-brand" : "bg-line-strong"
          )}
          style={{
            height: `${Math.round(Math.max(10, Math.min(100, (active ? level : 0.12) * 100)))}%`,
          }}
        />
      ))}
    </div>
  );
}
