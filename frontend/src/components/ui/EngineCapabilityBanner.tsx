"use client";

import React from "react";
import { KeyRound, Play, RotateCcw, Sparkles } from "lucide-react";
import { useDevPilot } from "@/lib/store";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export function EngineCapabilityBanner({
  offlineLabel,
  geminiUpgradeLabel,
  geminiRequired = false,
  isDemoActive = false,
  onLoadDemo,
  onExitDemo,
  demoLabel = "Try Demo",
  className,
}: {
  offlineLabel: string;
  geminiUpgradeLabel: string;
  geminiRequired?: boolean;
  isDemoActive?: boolean;
  onLoadDemo?: () => void;
  onExitDemo?: () => void;
  demoLabel?: string;
  className?: string;
}) {
  const { geminiKey, setByokModalOpen } = useDevPilot();

  return (
    <div
      className={cn(
        "flex flex-col justify-between gap-3 rounded-panel border px-4 py-3 sm:flex-row sm:items-center",
        isDemoActive
          ? "border-status-warn/35 bg-status-warn-bg"
          : "border-line bg-surface",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs min-w-0">
        {isDemoActive ? (
          <StatusBadge tone="warn" dot>
            Demo Data Active
          </StatusBadge>
        ) : geminiKey ? (
          <StatusBadge tone="strong" dot>
            Gemini BYOK Active
          </StatusBadge>
        ) : geminiRequired ? (
          <StatusBadge tone="warn" dot>
            Gemini Key Recommended
          </StatusBadge>
        ) : (
          <StatusBadge tone="neutral">No Key Required</StatusBadge>
        )}

        <span className="text-ink-secondary">
          <span className="text-ink-primary font-medium">Offline:</span> {offlineLabel}
        </span>

        <span className="hidden text-line-strong lg:inline" aria-hidden="true">
          ·
        </span>

        <span className="inline-flex items-center gap-1 text-ink-secondary">
          <Sparkles className="h-3 w-3 shrink-0 text-coral" />
          <span className="text-ink-primary font-medium">Gemini (optional):</span>{" "}
          {geminiUpgradeLabel}
        </span>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setByokModalOpen(true)}
          className={cn(
            "inline-flex min-h-[32px] items-center gap-1.5 rounded-control border px-2.5 font-mono text-[11px] transition-colors",
            geminiKey
              ? "border-status-strong/30 bg-status-strong-bg text-status-strong"
              : "border-line-strong bg-elevated text-ink-primary hover:border-coral/50"
          )}
        >
          <KeyRound className="h-3 w-3" />
          {geminiKey ? "Manage Key" : "Add Gemini Key"}
        </button>

        {isDemoActive && onExitDemo ? (
          <Button variant="ghost" size="sm" onClick={onExitDemo}>
            <RotateCcw className="h-3 w-3" />
            Exit Demo
          </Button>
        ) : (
          onLoadDemo && (
            <Button variant="secondary" size="sm" onClick={onLoadDemo}>
              <Play className="h-3 w-3 text-coral" />
              {demoLabel}
            </Button>
          )
        )}
      </div>
    </div>
  );
}
