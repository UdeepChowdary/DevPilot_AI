import type { Metadata } from "next";
import { FeatureLanding } from "@/components/marketing/FeatureLanding";

export const metadata: Metadata = {
  title: "GitHub Profile & Portfolio Analyzer",
  description:
    "Free open-source GitHub portfolio analyzer for software engineers. Inspect repository file trees for automated tests, CI/CD workflows, Dockerfiles, README depth, and exact default-branch commit counts.",
  keywords: [
    "github analyzer",
    "github profile analyzer",
    "github portfolio analyzer",
    "github repo audit",
    "open source github analyzer",
    "DevPilot AI",
  ],
  alternates: { canonical: "/features/github-analyzer" },
  openGraph: {
    title: "GitHub Profile & Portfolio Analyzer | DevPilot AI",
    description:
      "Recruiter-style GitHub portfolio audit inspecting tests, CI/CD, Dockerfiles, README depth, and exact commit totals.",
    url: "/features/github-analyzer",
    images: [{ url: "/features/github-analyzer.png", width: 1024, height: 635, alt: "DevPilot AI GitHub Profile Analyzer" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "GitHub Profile & Portfolio Analyzer | DevPilot AI",
    description: "Inspect real engineering hygiene in public GitHub repos — tests, CI/CD, Docker, and exact commits.",
    images: ["/features/github-analyzer.png"],
  },
};

export default function GitHubAnalyzerFeaturePage() {
  return (
    <FeatureLanding
      slug="github-analyzer"
      eyebrow="Feature · Portfolio Intelligence"
      headline="Deep"
      highlightWord="GitHub Profile Analyzer"
      subheadline="Evaluate any public GitHub profile on real engineering signals — automated tests, CI/CD workflows, Dockerfiles/manifests, README depth, and exact default-branch commit totals."
      appHref="/app/github"
      appCtaLabel="Launch GitHub Analyzer"
      imageSrc="/features/github-analyzer.png"
      imageAlt="DevPilot AI GitHub Profile Analyzer showing portfolio score gauge and 5-dimension audit"
      contrastTypical="Scores GitHub profiles mostly by star counts and bio length while ignoring missing tests, CI, or single-commit dumps."
      contrastDevPilot="Inspects real repository file trees, flags public-visibility limits honestly, and counts exact default-branch commits using GitHub Link headers."
      highlights={[
        {
          title: "5-Dimension Portfolio Audit",
          description: "Scores repository hygiene, documentation depth, testing/CI maturity, commit cadence, and language diversity.",
        },
        {
          title: "Exact Default-Branch Commits",
          description: "Uses GitHub REST Link headers to compute accurate commit counts instead of capped sample pages.",
        },
        {
          title: "Tests, CI/CD & Container Checks",
          description: "Detects test directories, GitHub Actions workflows, Dockerfiles, and dependency manifests per repository.",
        },
        {
          title: "Public Visibility Note",
          description: "Explicitly reminds reviewers that private company or academic repositories aren't observable in public scores.",
        },
        {
          title: "Grounded Recruiter Critique",
          description: "Generates interview talking points grounded in each repo's real languages and inspected signals.",
        },
        {
          title: "Optional PAT & Caching",
          description: "Unauthenticated scans are cached for 10 minutes; optional browser-only GitHub PAT raises API limits cleanly.",
        },
      ]}
      steps={[
        {
          num: "01",
          title: "Enter a GitHub handle",
          body: "Type any public username — or click 1-click Demo Mode to inspect the sample @demo-engineer audit.",
        },
        {
          num: "02",
          title: "Deep repository inspection",
          body: "DevPilot AI fetches top repos, scans file trees for tests/CI/Docker, and aggregates language bytes.",
        },
        {
          num: "03",
          title: "Follow prioritized fixes",
          body: "Review green/red flags, tackle high-impact repo fixes first, and export Markdown or PDF reports.",
        },
      ]}
      faqs={[
        {
          q: "Does the GitHub Analyzer penalize developers whose work is in private repos?",
          a: "DevPilot AI surfaces an explicit Public Visibility Note on every audit clarifying that scores reflect observable public repositories only and do not measure private company or academic impact.",
        },
        {
          q: "Do I need a GitHub Personal Access Token?",
          a: "No. Public scans work without a token (cached for 10 minutes per username). If GitHub's shared rate limit is hit, you can optionally add a browser-only PAT stored strictly in sessionStorage.",
        },
        {
          q: "Can I export the portfolio audit?",
          a: "Yes — copy the full Markdown report or download a formatted PDF audit directly from the tool.",
        },
      ]}
      relatedLinks={[
        {
          href: "/features/resume-analyzer",
          label: "Resume ATS Analyzer",
          desc: "Section-weighted ATS scoring, JD matching, and honest bullet audits.",
        },
        {
          href: "/features/leetcode-analyzer",
          label: "LeetCode & AST Analyzer",
          desc: "8-pillar DSA radar diagnostics and real Python ast.NodeVisitor complexity analysis.",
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
