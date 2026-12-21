import React from "react";
import { cn } from "@/lib/cn";

export function SkeletonBlock({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton-block", className)} />;
}

export function ModuleLoadingSkeleton({
  label = "Analyzing...",
  variant = "split",
}: {
  label?: string;
  variant?: "split" | "list" | "editor";
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="space-y-4"
    >
      <span className="sr-only">{label}</span>

      {variant === "split" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-panel border border-line bg-surface p-6 lg:col-span-4 space-y-4 flex flex-col items-center">
            <SkeletonBlock className="h-3 w-28" />
            <SkeletonBlock className="h-40 w-40 rounded-full" />
            <div className="flex gap-2">
              <SkeletonBlock className="h-5 w-16" />
              <SkeletonBlock className="h-5 w-20" />
            </div>
          </div>
          <div className="rounded-panel border border-line bg-surface p-6 lg:col-span-8 space-y-4">
            <SkeletonBlock className="h-3.5 w-44" />
            <div className="space-y-3 pt-2">
              {[100, 92, 86, 95, 78].map((w, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between">
                    <SkeletonBlock className="h-3 w-36" />
                    <SkeletonBlock className="h-3 w-12" />
                  </div>
                  <SkeletonBlock className="h-2" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-line-subtle">
              <SkeletonBlock className="h-14 w-full" />
              <SkeletonBlock className="h-14 w-full" />
            </div>
          </div>
        </div>
      )}

      {variant === "list" && (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-panel border border-line bg-surface p-5 space-y-3">
              <div className="flex justify-between items-center">
                <SkeletonBlock className="h-4 w-48" />
                <SkeletonBlock className="h-5 w-20" />
              </div>
              <SkeletonBlock className="h-3 w-4/5" />
              <div className="flex gap-2">
                <SkeletonBlock className="h-5 w-14" />
                <SkeletonBlock className="h-5 w-14" />
                <SkeletonBlock className="h-5 w-20" />
              </div>
            </div>
          ))}
        </div>
      )}

      {variant === "editor" && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <SkeletonBlock className="h-20 w-full" />
            <SkeletonBlock className="h-20 w-full" />
          </div>
          <SkeletonBlock className="h-6 w-40" />
          <SkeletonBlock className="h-24 w-full" />
        </div>
      )}
    </div>
  );
}
