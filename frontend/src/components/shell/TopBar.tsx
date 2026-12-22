"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Command, KeyRound, Menu, Settings, User } from "lucide-react";
import { useDevPilot } from "@/lib/store";
import { cn, scoreTone } from "@/lib/cn";

const ROUTE_LABELS: Record<string, { title: string; section: string }> = {
  "/app/dashboard": { section: "Console", title: "Dashboard" },
  "/app/resume": { section: "Workspace", title: "Resume Analyzer" },
  "/app/github": { section: "Workspace", title: "GitHub Analyzer" },
  "/app/interview": { section: "Workspace", title: "Mock Interview" },
  "/app/leetcode": { section: "Workspace", title: "LeetCode Coach" },
  "/app/settings": { section: "Console", title: "Settings" },
};

export function TopBar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const pathname = usePathname();
  const { geminiKey, setByokModalOpen, setCommandOpen, user, syncStatus, ersSummary } =
    useDevPilot();
  const meta = ROUTE_LABELS[pathname] || { section: "Console", title: "Workspace" };
  const tone = scoreTone(ersSummary.score);

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-canvas/90 px-4 backdrop-blur-sm sm:px-6">
      {/* Left: Mobile Drawer Trigger + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="rounded-control p-1.5 text-ink-muted hover:bg-elevated hover:text-ink-primary md:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden font-mono text-[11px] uppercase tracking-[0.06em] text-ink-subtle lg:inline">
            {meta.section}
          </span>
          <span className="hidden text-line-strong lg:inline">/</span>
          <span className="truncate font-display font-semibold tracking-tight text-ink-primary">
            {meta.title}
          </span>
        </div>
      </div>

      {/* Right: Functional Console Controls */}
      <div className="flex items-center gap-2 shrink-0">
        <Link
          href="/app/dashboard"
          className="hidden items-center gap-2 rounded-control border border-line bg-surface px-2.5 py-1.5 font-mono text-[11px] tabular-nums transition-colors hover:border-line-strong lg:flex"
          title={ersSummary.nextAction}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              tone === "strong" && "bg-status-strong",
              tone === "warn" && "bg-status-warn",
              tone === "critical" && "bg-status-critical",
              tone === "neutral" && "bg-ink-subtle"
            )}
          />
          <span className="text-ink-subtle">ERS</span>
          <span className="font-semibold text-ink-primary">
            {ersSummary.score !== null ? `${ersSummary.score}` : "—"}
          </span>
          {ersSummary.isPartial && (
            <span className="text-[10px] text-ink-subtle">
              ({ersSummary.testedCount}/4)
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="flex h-8 items-center gap-2 rounded-control border border-line bg-surface px-2.5 font-mono text-[11px] text-ink-muted transition-colors hover:border-line-strong hover:text-ink-primary"
          aria-label="Open command palette"
        >
          <Command className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Jump</span>
          <kbd className="rounded border border-line bg-elevated px-1 py-0.5 text-[10px] leading-none text-ink-subtle">
            K
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => setByokModalOpen(true)}
          className={cn(
            "flex h-8 items-center gap-1.5 rounded-control border px-2.5 font-mono text-[11px] transition-colors",
            geminiKey
              ? "border-emerald-brand/30 bg-emerald-muted text-emerald-brand"
              : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink-primary"
          )}
        >
          <KeyRound className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{geminiKey ? "BYOK Active" : "Local Mode"}</span>
        </button>

        <Link
          href="/app/settings"
          title="Settings"
          aria-label="Settings"
          className={cn(
            "hidden h-8 w-8 items-center justify-center rounded-control border transition-colors sm:flex",
            pathname === "/app/settings"
              ? "border-emerald-brand/40 bg-emerald-muted text-emerald-brand"
              : "border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink-primary"
          )}
        >
          <Settings className="h-3.5 w-3.5" />
        </Link>

        {user ? (
          <Link
            href="/app/settings"
            title={`${user.email || "Signed in"} · ${syncStatus}`}
            className="flex h-8 items-center gap-2 rounded-control border border-line bg-surface pl-1.5 pr-2.5 text-xs text-ink-primary transition-colors hover:border-line-strong"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-muted font-mono text-[10px] font-semibold text-emerald-brand">
              {(user.email?.[0] || "U").toUpperCase()}
            </span>
            <span className="hidden max-w-[96px] truncate sm:inline">
              {user.displayName || user.email?.split("@")[0] || "Account"}
            </span>
          </Link>
        ) : (
          <Link
            href="/auth"
            className="flex h-8 items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 font-mono text-[11px] text-ink-muted transition-colors hover:border-line-strong hover:text-ink-primary"
          >
            <User className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
}
