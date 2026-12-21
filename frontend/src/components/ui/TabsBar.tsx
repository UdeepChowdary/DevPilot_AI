"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export function TabsBar({
  tabs,
  activeId,
  onChange,
  layoutPrefix = "tab",
  className,
}: {
  tabs: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  layoutPrefix?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-line",
        className
      )}
      role="tablist"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative whitespace-nowrap px-3.5 py-2.5 text-sm font-medium transition-colors",
              active ? "text-ink-primary" : "text-ink-muted hover:text-ink-primary"
            )}
          >
            <span className="flex items-center gap-2">
              {tab.label}
              {tab.count !== undefined && (
                <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-ink-muted tabular-nums">
                  {tab.count}
                </span>
              )}
            </span>
            {active && (
              <motion.span
                layoutId={`${layoutPrefix}-underline`}
                transition={{ type: "spring", stiffness: 520, damping: 40 }}
                className="absolute inset-x-0 bottom-0 h-[2px] bg-emerald-brand"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
