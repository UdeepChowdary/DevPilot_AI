"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  GitBranch,
  Mic,
  Code2,
  Target,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  User,
  Star,
} from "lucide-react";
import { cn, scoreTone } from "@/lib/cn";
import { useDevPilot } from "@/lib/store";
import { DevPilotLogo } from "@/components/brand/DevPilotLogo";

const WORKSPACE_NAV = [
  { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/resume", label: "Resume Analyzer", icon: FileText },
  { href: "/app/github", label: "GitHub Analyzer", icon: GitBranch },
  { href: "/app/interview", label: "Mock Interview", icon: Mic },
  { href: "/app/leetcode", label: "LeetCode Coach", icon: Code2 },
];

const STRATEGY_NAV = [
  { href: "/app/dashboard#pipeline", label: "Placement Dashboard", icon: Target },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

function MiniErsRing({ score, size = 40 }: { score: number | null; size?: number }) {
  const stroke = 3;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = score === null ? 0 : Math.max(0, Math.min(100, score));
  const dashOffset = c - (pct / 100) * c;
  const tone = scoreTone(score);
  const strokeColor =
    tone === "strong"
      ? "#22C55E"
      : tone === "warn"
        ? "#F59E0B"
        : tone === "critical"
          ? "#EF4444"
          : "#272730";

  return (
    <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1D1D24" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={strokeColor}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={dashOffset}
        className="transition-all duration-500"
      />
    </svg>
  );
}

export function TelemetryRail() {
  const pathname = usePathname();
  const { railCollapsed, setRailCollapsed, ersSummary, user, syncStatus, logout } = useDevPilot();

  const renderNavItem = (item: {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }) => {
    const baseHref = item.href.split("#")[0];
    const isPlacement = item.href.includes("#pipeline");
    const active = isPlacement ? false : pathname === baseHref || pathname.startsWith(`${baseHref}/`);
    const Icon = item.icon;

    return (
      <Link
        key={item.href}
        href={item.href}
        title={railCollapsed ? item.label : undefined}
        className={cn(
          "group relative flex items-center gap-2.5 rounded-control px-2.5 py-2 text-[13px] transition-colors",
          railCollapsed && "justify-center px-0",
          active
            ? "bg-emerald-muted text-emerald-brand font-medium"
            : "text-ink-muted hover:bg-elevated hover:text-ink-primary"
        )}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-emerald-brand"
          />
        )}
        <Icon
          className={cn(
            "h-4 w-4 shrink-0 transition-colors",
            active ? "text-emerald-brand" : "text-ink-subtle group-hover:text-ink-primary"
          )}
          strokeWidth={1.75}
        />
        {!railCollapsed && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  return (
    <aside
      className={cn(
        "hidden shrink-0 flex-col border-r border-line bg-sidebar transition-[width] duration-200 md:flex",
        railCollapsed ? "w-[68px]" : "w-[248px]"
      )}
    >
      {/* Brand Header */}
      <div
        className={cn(
          "flex h-14 items-center border-b border-line",
          railCollapsed ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        <Link href="/" className="flex items-center overflow-hidden" aria-label="DevPilot AI Home">
          <DevPilotLogo variant={railCollapsed ? "symbol" : "dark"} size="sm" />
        </Link>
        {!railCollapsed && (
          <span className="rounded-badge border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle">
            v4.0
          </span>
        )}
      </div>

      {/* Live ERS Readiness Snapshot */}
      <div className={cn("border-b border-line p-3", railCollapsed && "flex justify-center px-2")}>
        {railCollapsed ? (
          <Link
            href="/app/dashboard"
            title={`ERS: ${ersSummary.score ?? "--"}/100 · ${ersSummary.nextAction}`}
            className="relative flex items-center justify-center rounded-control p-1 transition-colors hover:bg-elevated"
          >
            <MiniErsRing score={ersSummary.score} size={38} />
            <span className="absolute font-mono text-[10px] font-semibold text-ink-primary tabular-nums">
              {ersSummary.score ?? "--"}
            </span>
          </Link>
        ) : (
          <Link
            href="/app/dashboard"
            className="block rounded-control border border-line bg-surface p-3 transition-colors hover:border-line-strong"
          >
            <div className="flex items-center gap-3">
              <div className="relative flex shrink-0 items-center justify-center">
                <MiniErsRing score={ersSummary.score} size={42} />
                <span className="absolute font-mono text-[11px] font-semibold text-ink-primary tabular-nums">
                  {ersSummary.score ?? "--"}
                </span>
              </div>
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
                  Readiness Score
                </div>
                <div className="truncate font-mono text-xs font-medium text-ink-primary tabular-nums">
                  {ersSummary.score !== null ? `${ersSummary.score} / 100` : "Not scored yet"}
                  {ersSummary.grade ? ` · ${ersSummary.grade}` : ""}
                </div>
                <div className="mt-0.5 truncate font-mono text-[10px] text-emerald-brand">
                  {ersSummary.sprintLabel}
                </div>
              </div>
            </div>
            <div className="mt-2.5 border-t border-line-subtle pt-2 font-mono text-[10px] text-ink-muted truncate">
              Next: {ersSummary.nextAction}
            </div>
          </Link>
        )}
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto p-2.5" aria-label="Primary navigation">
        <div className="space-y-0.5">
          {!railCollapsed && (
            <div className="px-2.5 pb-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
              Workspace
            </div>
          )}
          {WORKSPACE_NAV.map(renderNavItem)}
        </div>

        <div className="space-y-0.5">
          {!railCollapsed && (
            <div className="px-2.5 pb-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle">
              Console
            </div>
          )}
          {STRATEGY_NAV.map(renderNavItem)}
        </div>
      </nav>

      {/* Profile & Collapse Footer */}
      <div className="border-t border-line p-2.5 space-y-2">
        {user ? (
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-control border border-line bg-surface p-2",
              railCollapsed && "justify-center p-1.5"
            )}
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-muted font-mono text-[11px] font-semibold text-emerald-brand">
              {(user.email?.[0] || "U").toUpperCase()}
            </div>
            {!railCollapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-ink-primary">
                    {user.displayName || user.email?.split("@")[0] || "Engineer"}
                  </div>
                  <div className="truncate font-mono text-[10px] text-ink-subtle">
                    {syncStatus === "syncing"
                      ? "Syncing cloud..."
                      : syncStatus === "synced"
                        ? "Cloud synced"
                        : syncStatus === "error"
                          ? "Sync error"
                          : "Connected"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void logout()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded p-1 text-ink-subtle transition-colors hover:bg-elevated hover:text-status-critical"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        ) : (
          <Link
            href="/auth"
            title={railCollapsed ? "Sign in" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-control border border-line bg-surface px-2.5 py-2 text-xs text-ink-muted transition-colors hover:border-line-strong hover:text-ink-primary",
              railCollapsed && "justify-center px-0"
            )}
          >
            <User className="h-4 w-4 shrink-0 text-blue-brand" />
            {!railCollapsed && <span className="truncate">Sign in for cloud sync</span>}
          </Link>
        )}

        <a
          href="https://github.com/UdeepChowdary/DevPilot_AI"
          target="_blank"
          rel="noopener noreferrer"
          title={railCollapsed ? "Star DevPilot AI on GitHub" : undefined}
          className={cn(
            "flex w-full items-center gap-2 rounded-control border border-line bg-surface px-2.5 py-2 text-xs text-ink-secondary transition-colors hover:border-coral/40 hover:text-ink-primary",
            railCollapsed && "justify-center px-0"
          )}
        >
          <Star className="h-3.5 w-3.5 shrink-0 text-coral" />
          {!railCollapsed && <span className="truncate">Star on GitHub</span>}
        </a>

        <button
          type="button"
          onClick={() => setRailCollapsed(!railCollapsed)}
          title={railCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn(
            "flex w-full items-center gap-2 rounded-control px-2.5 py-1.5 font-mono text-[11px] text-ink-subtle transition-colors hover:bg-elevated hover:text-ink-primary",
            railCollapsed && "justify-center px-0"
          )}
        >
          {railCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4" />
              <span>Collapse sidebar</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
