"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Loader2, RefreshCw, WifiOff, X } from "lucide-react";
import { useDevPilot } from "@/lib/store";
import { cn } from "@/lib/cn";

/**
 * Slim inline status strip rendered directly beneath the TopBar inside /app/*.
 * Stays completely hidden on warm backends (<2.5s response), displays honest
 * elapsed time + typical Render cold-start range while waking, flashes green
 * for 3s on recovery, and surfaces a Retry button on timeout/error.
 */
export function BackendStatusBanner() {
  const { backendWake } = useDevPilot();
  const visible = backendWake.showBanner && !backendWake.dismissed;

  // Asymptotic curve approaching 95% smoothly over ~60s (never fakes 100% before 200 OK).
  const progressPct =
    backendWake.status === "ready"
      ? 100
      : Math.min(95, Math.round((1 - Math.exp(-backendWake.elapsedSec / 28)) * 100));

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          key="backend-status-banner"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="overflow-hidden border-b border-line"
        >
          <div
            className={cn(
              "relative px-4 py-2 text-xs sm:px-6",
              backendWake.status === "waking" && "bg-status-warn-bg text-status-warn",
              backendWake.status === "ready" && "bg-status-strong-bg text-status-strong",
              backendWake.status === "error" && "bg-status-critical-bg text-status-critical"
            )}
          >
            <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {backendWake.status === "waking" && (
                  <>
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                    <span className="font-mono text-[11px] font-medium tabular-nums">
                      Waking up API server · {backendWake.elapsedSec}s elapsed · usually 40–60s
                    </span>
                    <span className="hidden text-[11px] text-ink-muted md:inline">
                      — Demo Mode works right away while Render boots.
                    </span>
                  </>
                )}

                {backendWake.status === "ready" && (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-mono text-[11px] font-medium">
                      API server ready · live scans enabled
                    </span>
                  </>
                )}

                {backendWake.status === "error" && (
                  <>
                    <WifiOff className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-mono text-[11px] font-medium">
                      API server is taking longer than usual or unreachable.
                    </span>
                    <span className="hidden text-[11px] text-ink-muted md:inline">
                      — Try retrying, or explore Demo Mode while it finishes booting.
                    </span>
                  </>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {backendWake.status === "error" && (
                  <button
                    type="button"
                    onClick={backendWake.retry}
                    className="inline-flex items-center gap-1 rounded-control border border-status-critical/40 bg-canvas/70 px-2.5 py-1 font-mono text-[11px] font-medium text-ink-primary transition-colors hover:border-ink-primary"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Retry
                  </button>
                )}
                {backendWake.status !== "ready" && (
                  <button
                    type="button"
                    onClick={backendWake.dismiss}
                    aria-label="Dismiss server status banner"
                    className="rounded-control p-1 text-current/70 transition-colors hover:bg-canvas/40 hover:text-current"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {backendWake.status === "waking" && (
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] bg-status-warn/15"
              >
                <div
                  className="h-full bg-status-warn transition-[width] duration-300 ease-out"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
