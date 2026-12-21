"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  LayoutDashboard,
  FileText,
  GitBranch,
  Mic,
  Code2,
  KeyRound,
  Home,
  PanelLeft,
  UserCheck,
  Settings,
  Star,
} from "lucide-react";
import { useDevPilot } from "@/lib/store";

export function CommandPalette() {
  const router = useRouter();
  const {
    commandOpen,
    setCommandOpen,
    setByokModalOpen,
    railCollapsed,
    setRailCollapsed,
  } = useDevPilot();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      } else if (e.key === "Escape" && commandOpen) {
        setCommandOpen(false);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [commandOpen, setCommandOpen]);

  if (!commandOpen) return null;

  const runAndClose = (fn: () => void) => {
    setCommandOpen(false);
    fn();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-[15vh] backdrop-blur-[4px]"
      onClick={() => setCommandOpen(false)}
    >
      <div className="w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
        <Command label="Command Palette">
          <Command.Input autoFocus placeholder="Jump to workspace module or action..." />
          <Command.List>
            <Command.Empty>No matching commands.</Command.Empty>
            <Command.Group heading="Workspace">
              <Command.Item onSelect={() => runAndClose(() => router.push("/app/dashboard"))}>
                <span className="flex items-center gap-2.5">
                  <LayoutDashboard className="h-4 w-4 text-emerald-brand" /> Dashboard &amp; Placement
                </span>
                <span className="font-mono text-[10px] text-ink-subtle">ERS</span>
              </Command.Item>
              <Command.Item onSelect={() => runAndClose(() => router.push("/app/resume"))}>
                <span className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-ink-muted" /> Resume Analyzer
                </span>
                <span className="font-mono text-[10px] text-ink-subtle">ATS</span>
              </Command.Item>
              <Command.Item onSelect={() => runAndClose(() => router.push("/app/github"))}>
                <span className="flex items-center gap-2.5">
                  <GitBranch className="h-4 w-4 text-ink-muted" /> GitHub Analyzer
                </span>
                <span className="font-mono text-[10px] text-ink-subtle">REPOS</span>
              </Command.Item>
              <Command.Item onSelect={() => runAndClose(() => router.push("/app/interview"))}>
                <span className="flex items-center gap-2.5">
                  <Mic className="h-4 w-4 text-ink-muted" /> AI Mock Interview
                </span>
                <span className="font-mono text-[10px] text-ink-subtle">ROOM</span>
              </Command.Item>
              <Command.Item onSelect={() => runAndClose(() => router.push("/app/leetcode"))}>
                <span className="flex items-center gap-2.5">
                  <Code2 className="h-4 w-4 text-ink-muted" /> LeetCode Coach
                </span>
                <span className="font-mono text-[10px] text-ink-subtle">AST</span>
              </Command.Item>
              <Command.Item onSelect={() => runAndClose(() => router.push("/app/settings"))}>
                <span className="flex items-center gap-2.5">
                  <Settings className="h-4 w-4 text-ink-muted" /> Settings &amp; API Keys
                </span>
              </Command.Item>
              <Command.Item onSelect={() => runAndClose(() => router.push("/"))}>
                <span className="flex items-center gap-2.5">
                  <Home className="h-4 w-4 text-ink-muted" /> Landing Page
                </span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Console Actions">
              <Command.Item onSelect={() => runAndClose(() => setByokModalOpen(true))}>
                <span className="flex items-center gap-2.5">
                  <KeyRound className="h-4 w-4 text-blue-brand" /> Configure Gemini BYOK Key
                </span>
              </Command.Item>
              <Command.Item onSelect={() => runAndClose(() => setRailCollapsed(!railCollapsed))}>
                <span className="flex items-center gap-2.5">
                  <PanelLeft className="h-4 w-4 text-ink-muted" /> Toggle Sidebar
                </span>
              </Command.Item>
              <Command.Item onSelect={() => runAndClose(() => router.push("/auth"))}>
                <span className="flex items-center gap-2.5">
                  <UserCheck className="h-4 w-4 text-ink-muted" /> Account &amp; Cloud Sync
                </span>
              </Command.Item>
              <Command.Item
                onSelect={() =>
                  runAndClose(() =>
                    window.open(
                      "https://github.com/UdeepChowdary/DevPilot_AI",
                      "_blank",
                      "noopener,noreferrer"
                    )
                  )
                }
              >
                <span className="flex items-center gap-2.5">
                  <Star className="h-4 w-4 text-coral" /> Star DevPilot AI on GitHub
                </span>
                <span className="font-mono text-[10px] text-ink-subtle">OPEN SOURCE</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
