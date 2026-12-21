import React from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "strong" | "warn" | "critical" | "cobalt" | "teal" | "neutral" | "baseline";

const TONE_MAP: Record<BadgeTone, string> = {
  strong: "bg-status-strong-bg text-status-strong border border-status-strong/25",
  warn: "bg-status-warn-bg text-status-warn border border-status-warn/25",
  critical: "bg-status-critical-bg text-status-critical border border-status-critical/25",
  cobalt: "bg-blue-muted text-blue-brand border border-blue-brand/25",
  teal: "bg-emerald-muted text-emerald-brand border border-emerald-brand/25",
  neutral: "bg-elevated text-ink-muted border border-line",
  baseline: "bg-transparent text-ink-subtle border border-dashed border-line-strong",
};

export function StatusBadge({
  tone = "neutral",
  dot = false,
  className,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-badge px-2 py-0.5 font-mono text-[11px] font-medium tracking-tight tabular-nums",
        TONE_MAP[tone],
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            tone === "strong" && "bg-status-strong",
            tone === "warn" && "bg-status-warn",
            tone === "critical" && "bg-status-critical",
            tone === "cobalt" && "bg-blue-brand",
            tone === "teal" && "bg-emerald-brand",
            (tone === "neutral" || tone === "baseline") && "bg-ink-subtle"
          )}
        />
      )}
      {children}
    </span>
  );
}
