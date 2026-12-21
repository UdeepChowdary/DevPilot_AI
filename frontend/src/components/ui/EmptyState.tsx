import React from "react";
import { Crosshair } from "lucide-react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-panel border border-dashed border-line-strong bg-surface/70 px-6 py-14 text-center">
      <div className="mb-3.5 flex h-10 w-10 items-center justify-center rounded-control border border-line bg-elevated text-emerald-brand">
        <Crosshair className="h-5 w-5" strokeWidth={1.6} />
      </div>
      <h3 className="font-display text-lg font-semibold tracking-tight text-ink-primary">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-ink-muted text-pretty">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
