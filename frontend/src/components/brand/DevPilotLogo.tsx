import React from "react";
import { cn } from "@/lib/cn";

export function DevPilotSymbol({
  className,
  size = 28,
  color = "currentColor",
  accentTail,
}: {
  className?: string;
  size?: number;
  color?: string;
  accentTail?: string;
}) {
  const height = Math.round(size * (193 / 315));
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 315 193"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <polygon points="70,0 153,0 315,135.5 231,135.5" fill={color} />
      <polygon points="0,82 85,82 149,135.5 66,135.5" fill={accentTail || color} />
      <polygon points="149,135.5 231,135.5 165,193 93,193" fill={color} />
    </svg>
  );
}

export function DevPilotLogo({
  variant = "dark",
  size = "md",
  showTagline = false,
  className,
}: {
  variant?: "dark" | "light" | "mono-white" | "mono-dark" | "symbol";
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}) {
  const symSize = size === "lg" ? 42 : size === "sm" ? 24 : 30;
  const textSize =
    size === "lg"
      ? "text-[22px] tracking-[0.06em]"
      : size === "sm"
        ? "text-[14px] tracking-[0.05em]"
        : "text-[17px] tracking-[0.055em]";

  const primaryColor =
    variant === "light" || variant === "mono-dark" ? "#09090B" : "#FAFAFA";
  const aiColor =
    variant === "mono-white"
      ? "#FFFFFF"
      : variant === "mono-dark"
        ? "#09090B"
        : variant === "light"
          ? "#C4543B"
          : "#E06D53";

  if (variant === "symbol") {
    return (
      <DevPilotSymbol
        size={symSize}
        color={primaryColor}
        accentTail={variant === "symbol" ? "#E06D53" : undefined}
        className={className}
      />
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <DevPilotSymbol size={symSize} color={primaryColor} accentTail={aiColor} />
      <span className="flex flex-col leading-none">
        <span
          className={cn("font-wordmark font-normal whitespace-nowrap", textSize)}
          style={{ color: primaryColor }}
        >
          DevPilot <span style={{ color: aiColor }}>AI</span>
        </span>
        {showTagline && (
          <span className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.22em] text-ink-secondary">
            Build. Prepare. Get Hired.
          </span>
        )}
      </span>
    </span>
  );
}
