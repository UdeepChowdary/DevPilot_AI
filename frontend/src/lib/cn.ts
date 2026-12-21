export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function scoreTone(score: number | null | undefined, benchmark?: number): "strong" | "warn" | "critical" | "neutral" {
  if (score === null || score === undefined || Number.isNaN(score)) return "neutral";
  if (benchmark !== undefined && score >= benchmark) return "strong";
  if (score >= 80) return "strong";
  if (score >= 55) return "warn";
  return "critical";
}
