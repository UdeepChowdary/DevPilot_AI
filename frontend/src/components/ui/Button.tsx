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
        "inline-flex items-center justify-center gap-2 rounded-control font-sans font-medium transition-all duration-150 active:translate-y-[1px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral/55 disabled:cursor-not-allowed disabled:opacity-45",
        size === "sm" && "min-h-[34px] px-3 text-xs",
        size === "md" && "min-h-[40px] px-4 text-sm",
        size === "lg" && "min-h-[44px] px-5 text-sm",
        variant === "primary" &&
          "bg-[#FAFAFA] text-[#09090B] font-semibold hover:bg-[#E4E4E7]",
        variant === "secondary" &&
          "border border-line bg-elevated text-ink-primary hover:border-line-strong hover:bg-[#23232C]",
        variant === "ghost" && "text-ink-muted hover:bg-elevated hover:text-ink-primary",
        variant === "danger" &&
          "border border-status-critical/40 bg-status-critical-bg text-status-critical hover:bg-status-critical/20",
        className
      )}
      {...props}
    />
  );
}
