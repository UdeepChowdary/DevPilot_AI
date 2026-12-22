export interface PillarScoresInput {
  resume: number | null;
  github: number | null;
  interview: number | null;
  leetcode: number | null;
}

export interface UnifiedErsResult {
  score: number | null;
  grade: string | null;
  gradeLabel: string;
  testedCount: number;
  isPartial: boolean;
  sprintLabel: string;
  nextAction: string;
}

export function gradeFromScore(score: number): { grade: string; label: string } {
  if (score >= 90) return { grade: "A+", label: "Elite Tier-1 Candidate" };
  if (score >= 80) return { grade: "A", label: "Strong Placement Contender" };
  if (score >= 68) return { grade: "B", label: "Placement Ready" };
  if (score >= 52) return { grade: "C", label: "Developing Readiness" };
  return { grade: "D", label: "High-Risk Foundation" };
}

/**
 * Single source of truth for Engineering Readiness Score across the v4 UI.
 * Never pads untested pillars with an invented 50-point baseline:
 *  - 0/4 tested -> score is null ("Not scored yet")
 *  - 1..3/4 tested -> mean of tested pillars, explicitly marked partial
 *  - 4/4 tested -> full 4-pillar mean
 */
export function computeUnifiedErs(scores: PillarScoresInput): UnifiedErsResult {
  const entries = [
    { label: "Resume", val: scores.resume },
    { label: "GitHub", val: scores.github },
    { label: "Interview", val: scores.interview },
    { label: "LeetCode", val: scores.leetcode },
  ];

  const tested = entries.filter((e): e is { label: string; val: number } => e.val !== null);
  const testedCount = tested.length;
  const isPartial = testedCount > 0 && testedCount < 4;

  const firstUntested = entries.find((e) => e.val === null);
  const lowest = tested.length
    ? [...tested].sort((a, b) => a.val - b.val)[0]
    : null;

  if (testedCount === 0) {
    return {
      score: null,
      grade: null,
      gradeLabel: "No diagnostics completed yet",
      testedCount: 0,
      isPartial: false,
      sprintLabel: "0/4 DIAGNOSTICS",
      nextAction: "Run Resume scan",
    };
  }

  const score = Math.round(tested.reduce((acc, e) => acc + e.val, 0) / testedCount);
  const { grade, label } = gradeFromScore(score);

  return {
    score,
    grade,
    gradeLabel: isPartial ? `${label} (partial — ${testedCount}/4 tested)` : label,
    testedCount,
    isPartial,
    sprintLabel: isPartial ? `${testedCount}/4 TESTED · PARTIAL` : "ALL PILLARS LIVE",
    nextAction: firstUntested
      ? `Run ${firstUntested.label} scan`
      : lowest
        ? `Lift ${lowest.label} (${lowest.val})`
        : "Run Resume scan",
  };
}
