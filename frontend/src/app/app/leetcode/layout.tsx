import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "LeetCode Coach & Python AST Analyzer",
  description:
    "LeetCode GraphQL profile diagnostics across 8 algorithmic pillars, adaptive practice roadmaps, and a Python ast.NodeVisitor time/space complexity and anti-pattern analyzer.",
  alternates: { canonical: "/app/leetcode" },
  openGraph: {
    title: "LeetCode Coach & Python AST Analyzer | DevPilot AI",
    description:
      "8-pillar LeetCode radar diagnostics, curated roadmaps, and real Python AST complexity analysis.",
    url: "/app/leetcode",
  },
};

export default function LeetCodeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
