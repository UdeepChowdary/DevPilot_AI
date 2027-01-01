"use client";

import React, { useState } from "react";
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
  Star,
  X,
} from "lucide-react";
import { TelemetryRail } from "@/components/shell/TelemetryRail";
import { TopBar } from "@/components/shell/TopBar";
import { BackendStatusBanner } from "@/components/shell/BackendStatusBanner";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { ByokModal } from "@/components/shell/ByokModal";
import { DevPilotLogo } from "@/components/brand/DevPilotLogo";
import { cn } from "@/lib/cn";

const MOBILE_NAV = [
  { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/resume", label: "Resume Analyzer", icon: FileText },
  { href: "/app/github", label: "GitHub Analyzer", icon: GitBranch },
  { href: "/app/interview", label: "Mock Interview", icon: Mic },
  { href: "/app/leetcode", label: "LeetCode Coach", icon: Code2 },
  { href: "/app/dashboard#pipeline", label: "Placement Dashboard", icon: Target },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

export default function AppShellLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-[100dvh] bg-canvas text-ink-primary">
      {/* Persistent Collapsible Obsidian Sidebar */}
      <TelemetryRail />

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div className="fixed inset-0 bg-black/70 backdrop-blur-[2px]" />
          <div
            className="relative z-10 flex w-72 flex-col border-r border-line bg-sidebar p-4 shadow-console"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-line pb-3.5">
              <Link href="/" onClick={() => setMobileOpen(false)}>
                <DevPilotLogo variant="dark" size="sm" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-control p-1 text-ink-muted hover:bg-elevated hover:text-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="space-y-1" aria-label="Primary navigation">
              {MOBILE_NAV.map(({ href, label, icon: Icon }) => {
                const baseHref = href.split("#")[0];
                const active =
                  !href.includes("#") && (pathname === baseHref || pathname.startsWith(`${baseHref}/`));
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-control px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-emerald-muted text-emerald-brand"
                        : "text-ink-muted hover:bg-elevated hover:text-ink-primary"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    {label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-auto border-t border-line pt-3">
              <a
                href="https://github.com/UdeepChowdary/DevPilot_AI"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-control border border-line bg-surface px-3 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:border-coral/40 hover:text-ink-primary"
              >
                <Star className="h-4 w-4 shrink-0 text-coral" strokeWidth={1.75} />
                Star on GitHub
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenMobileNav={() => setMobileOpen(true)} />
        <BackendStatusBanner />
        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1360px]">{children}</div>
        </main>
      </div>

      <CommandPalette />
      <ByokModal />
    </div>
  );
}
