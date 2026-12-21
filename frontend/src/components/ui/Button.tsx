import React from "react";
import { cn } from "@/lib/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-control font-sans font-medium transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-brand/45 disabled:cursor-not-allowed disabled:opacity-45",
        size === "sm" && "h-8 px-3 text-xs",
        size === "md" && "h-9 px-4 text-sm",
        size === "lg" && "h-11 px-5 text-sm",
        variant === "primary" &&
          "bg-emerald-brand text-[#090D12] font-semibold hover:bg-emerald-hover shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]",
        variant === "secondary" &&
          "border border-line bg-elevated text-ink-primary hover:border-line-strong hover:bg-[#1F2C3C]",
        variant === "ghost" && "text-ink-muted hover:bg-elevated hover:text-ink-primary",
        variant === "danger" &&
          "border border-status-critical/40 bg-status-critical-bg text-status-critical hover:bg-status-critical/20",
        className
      )}
      {...props}
    />
  );
}
