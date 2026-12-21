import React from "react";
import { cn, scoreTone } from "@/lib/cn";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TabularCounter } from "@/components/motion/TabularCounter";

export function MetricTile({
  label,
  value,
  suffix = "",
  delta,
  badgeText,
  benchmark,
  className,
  footer,
}: {
  label: string;
  value: number | string | null;
  suffix?: string;
  delta?: string;
  badgeText?: string;
  benchmark?: number;
  className?: string;
  footer?: React.ReactNode;
}) {
  const numVal = typeof value === "number" ? value : null;
  const tone = scoreTone(numVal, benchmark);

  return (
    <div
      className={cn(
        "flex flex-col justify-between rounded-panel border border-line bg-surface p-4 shadow-card transition-colors hover:border-line-strong",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-subtle">{label}</span>
        {badgeText && (
          <StatusBadge tone={numVal === null ? "baseline" : tone} dot={numVal !== null}>
            {badgeText}
          </StatusBadge>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-1.5">
        {numVal !== null ? (
          <span
            className={cn(
              "font-mono text-3xl font-semibold leading-none tabular-nums",
              tone === "strong" && "text-status-strong",
              tone === "warn" && "text-status-warn",
              tone === "critical" && "text-status-critical",
              tone === "neutral" && "text-ink-primary"
            )}
          >
            <TabularCounter value={numVal} />
          </span>
        ) : (
          <span className="font-mono text-2xl font-medium leading-none text-ink-subtle tabular-nums">
            {value ?? "—"}
          </span>
        )}
        {suffix && <span className="font-mono text-xs text-ink-subtle">{suffix}</span>}
        {delta && (
          <span className="ml-auto font-mono text-xs text-ink-muted tabular-nums">{delta}</span>
        )}
      </div>

      {footer && <div className="mt-3 border-t border-line-subtle pt-2.5">{footer}</div>}
    </div>
  );
}
