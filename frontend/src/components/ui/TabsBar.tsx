"use client";

import React, { useRef } from "react";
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
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft")
      next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    onChange(tabs[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div
      className={cn(
        "no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-line",
        className
      )}
      role="tablist"
    >
      {tabs.map((tab, index) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "relative whitespace-nowrap px-3.5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-coral/55",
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
