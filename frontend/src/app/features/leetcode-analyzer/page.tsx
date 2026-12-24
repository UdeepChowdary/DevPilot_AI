import type { Metadata } from "next";
import { FeatureLanding } from "@/components/marketing/FeatureLanding";

export const metadata: Metadata = {
  title: "LeetCode Analyzer & Python AST Complexity Coach",
  description:
    "Free open-source LeetCode analyzer with live GraphQL stats, 8-pillar DSA radar diagnostics, adaptive practice roadmaps, and a Python ast.NodeVisitor time and space complexity analyzer.",
  keywords: [
    "leetcode analyzer",
    "leetcode profile analyzer",
    "python AST complexity analyzer",
    "time complexity analyzer",
    "DSA topic radar",
    "DevPilot AI",
  ],
  alternates: { canonical: "/features/leetcode-analyzer" },
  openGraph: {
    title: "LeetCode Analyzer & Python AST Complexity Coach | DevPilot AI",
    description:
      "Analyze LeetCode coverage across 8 algorithmic pillars and inspect real Big-O complexity with Python's ast.NodeVisitor.",
    url: "/features/leetcode-analyzer",
    images: [{ url: "/features/leetcode-analyzer.png", width: 1024, height: 635, alt: "DevPilot AI LeetCode Coach and 8-Pillar Radar" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "LeetCode Analyzer & Python AST Complexity Coach | DevPilot AI",
    description: "8-pillar DSA diagnostics + Python AST complexity & anti-pattern analyzer.",
    images: ["/features/leetcode-analyzer.png"],
  },
};

export default function LeetCodeAnalyzerFeaturePage() {
  return (
    <FeatureLanding
      slug="leetcode-analyzer"
      eyebrow="Feature · Algorithmic Diagnostics"
      headline="LeetCode &"
      highlightWord="Python AST Analyzer"
      subheadline="Map your LeetCode progress across 8 core algorithmic pillars using live GraphQL stats, build adaptive roadmaps, and analyze Python time/space complexity with a real AST visitor instead of regex."
      appHref="/app/leetcode"
      appCtaLabel="Launch LeetCode Coach"
      imageSrc="/features/leetcode-analyzer.png"
      imageAlt="DevPilot AI LeetCode Coach showing 8-pillar algorithmic radar and solved counts"
      contrastTypical="Regex-guesses Big-O complexity and flags `for x in sorted(nums):` as O(N² log N) or binary search as O(N)."
      contrastDevPilot="Uses Python's `ast.NodeVisitor` to distinguish iterables evaluated once from loop bodies, halving loops, heap usage, and unmemoized branching recursion."
      highlights={[
        {
          title: "8-Pillar DSA Radar",
          description: "Maps LeetCode topic tags into Arrays, Two Pointers, Binary Search, Trees, Graphs, DP, Heaps, and Backtracking.",
        },
        {
          title: "Live GraphQL Telemetry",
          description: "Pulls Easy/Medium/Hard solved totals, contest ranking, and recent acceptance activity directly from LeetCode.",
        },
        {
          title: "Python ast.NodeVisitor Engine",
          description: "Accurately detects O(log N) halving loops, O(N log N) sorting, O(2^N) unmemoized recursion, and memoized DP.",
        },
        {
          title: "Anti-Pattern Detection",
          description: "Catches real bottlenecks like list.pop(0) in loops, string '+=' loops, linear 'in' scans on lists, and sorting inside loop bodies.",
        },
        {
          title: "Curated Adaptive Roadmaps",
          description: "Includes FAANG/Big Tech 75, FinTech & Low-Latency, and Placement Sprint problem tracks tailored to weak pillars.",
        },
        {
          title: "Cross-Language Fallback",
          description: "Also includes brace- and keyword-aware heuristic analysis for C++, Java, JavaScript/TypeScript, and Go snippets.",
        },
      ]}
      steps={[
        {
          num: "01",
          title: "Enter your LeetCode handle",
          body: "Fetch real GraphQL stats and tag coverage — or click 1-click Demo Mode to explore @demo-coder.",
        },
        {
          num: "02",
          title: "Spot weak pillars",
          body: "Compare your 8-pillar radar against target hiring bars to pinpoint exact blind spots.",
        },
        {
          num: "03",
          title: "Audit solution complexity",
          body: "Paste Python code into the AST lab to verify Big-O time/space complexity and catch hidden anti-patterns.",
        },
      ]}
      faqs={[
        {
          q: "How does DevPilot AI calculate Python time complexity?",
          a: "Valid Python code is parsed with Python's built-in ast module and traversed by a custom ast.NodeVisitor. Loop iterables (like sorted(nums) in for x in sorted(nums):) are evaluated at the enclosing loop depth so they report O(N log N) accurately.",
        },
        {
          q: "Does the LeetCode Coach work for C++, Java, or JavaScript?",
          a: "Yes. When code isn't valid Python syntax, DevPilot AI automatically runs a brace-aware heuristic analyzer for C++, Java, JavaScript/TypeScript, and Go.",
        },
        {
          q: "Do I need to sign in to check my LeetCode stats?",
          a: "No. Public handles and Demo Mode both work without creating an account.",
        },
      ]}
      relatedLinks={[
        {
          href: "/features/resume-analyzer",
          label: "Resume ATS Analyzer",
          desc: "Section-weighted ATS scoring, JD matching, and honest bullet audits.",
        },
        {
          href: "/features/github-analyzer",
          label: "GitHub Analyzer",
          desc: "Audit repo trees for tests, CI/CD, Dockerfiles, README depth, and real commit counts.",
        },
        {
          href: "/features/mock-interview",
          label: "AI Mock Interview",
          desc: "Practice resume-tailored technical and behavioral loops with rubric grading.",
        },
      ]}
    />
  );
}
