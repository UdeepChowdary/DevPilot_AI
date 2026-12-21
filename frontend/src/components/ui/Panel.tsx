import React from "react";
import { cn } from "@/lib/cn";

export function Panel({
  className,
  children,
  shimmer = false,
}: {
  className?: string;
  children: React.ReactNode;
  shimmer?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-panel border border-line bg-surface shadow-card",
        className
      )}
    >
      {shimmer && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-line-subtle">
          <div className="telemetry-scan-bar h-full w-1/3 bg-gradient-to-r from-transparent via-emerald-brand to-transparent" />
        </div>
      )}
      {children}
    </div>
  );
}
