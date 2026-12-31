import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const SOFTWARE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "DevPilot AI",
  url: "https://www.devpilotai.app",
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Web",
  description:
    "Open-source engineering career readiness platform with evidence-verified resume ATS scoring, deep GitHub portfolio audits, mock interviews, LeetCode Python AST complexity analysis, and placement tracking.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  codeRepository: "https://github.com/UdeepChowdary/DevPilot_AI",
  license: "https://opensource.org/licenses/MIT",
};
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Minus, Star, Terminal } from "lucide-react";
import { LandingChoreo } from "@/components/motion/LandingChoreo";
import { LandingHeroSpecimen } from "@/components/shell/LandingHeroSpecimen";
import { LandingPreviewCard } from "@/components/shell/LandingPreviewCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DevPilotLogo, DevPilotSymbol } from "@/components/brand/DevPilotLogo";

const CONTRAST_ROWS = [
  {
    area: "Resume rewrites",
    typical: "Invents percentages on bullets with no numbers.",
    devpilot: "Preserves real metrics and flags missing ones with [add measured impact].",
  },
  {
    area: "GitHub scoring",
    typical: "Counts stars and bio length, ignoring tests, CI, or commit dumps.",
    devpilot: "Scans file trees, tests, workflows, README depth, and exact Link-header commit counts.",
  },
  {
    area: "Mock interviews",
    typical: "Grades every answer against generic buzzwords.",
    devpilot: "Matches question-specific expectations and probes the exact concept you missed.",
  },
  {
    area: "Code complexity",
    typical: "Regex-guesses loop lines and mislabels binary search as O(N).",
    devpilot: "Runs Python ast.NodeVisitor for halving loops, sorting-in-loops, and memoization.",
  },
  {
    area: "Pipeline & rank",
    typical: "Auto-loads fake offers or invents contest ranks.",
    devpilot: "Starts pipelines empty and marks self-reported stats honestly as Unranked.",
  },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Bring real engineering artifacts",
    body: "Upload a PDF, DOCX, or TXT resume, connect a public GitHub handle or LeetCode username, and optionally attach a browser-only Gemini key.",
  },
  {
    num: "02",
    title: "Verify every claim with evidence",
    body: "Five stateless Python engines cross-check listed skills against bullets, scan repo trees, parse Python ASTs, and score answers against rubrics.",
  },
  {
    num: "03",
    title: "Execute a focused readiness sprint",
    body: "Review your composite Engineering Readiness Score, close real benchmark gaps, track live applications, and export PDF dossiers.",
  },
];

const FAQS = [
  {
    q: "Do I need a Gemini API key to use DevPilot AI?",
    a: "No. All five modules run locally with deterministic parsers, AST inspection, and expectation-matched rubrics. Gemini BYOK is optional for LLM bullet rewrites, richer critiques, and spoken audio transcription.",
  },
  {
    q: "Where are my resume, API keys, and GitHub token stored?",
    a: "API keys and optional GitHub PATs live strictly in browser sessionStorage and travel per request via HTTP headers. Resumes are parsed statelessly in memory and never saved unless you explicitly sign in with Firebase.",
  },
  {
    q: "Why does the Application Pipeline start empty?",
    a: "To keep funnel metrics authentic. You add real applications (or import exported JSON) directly, with an explicit opt-in Load Sample Pipeline button to preview the Kanban board.",
  },
  {
    q: "How are GitHub commit counts calculated accurately?",
    a: "The inspector requests up to 100 commits on each repository's default branch and follows the GitHub Link header (rel=\"last\") via per_page=1 when a repository exceeds 100 commits.",
  },
  {
    q: "Why is interview audio capped at 4 MB?",
    a: "The interview room records low-bitrate webm/opus (32 kbps, roughly 0.5–1 MB for 3 minutes) so spoken answers stay comfortably beneath serverless request body caps while keeping transcription clear.",
  },
  {
    q: "Is the previous Streamlit v3.3 application still available?",
    a: "Yes. app.py and pages/*.py remain intact alongside the Next.js + FastAPI v4.0.0 architecture until full parity verification is completed.",
  },
];

const WAVE_BARS = [24, 48, 72, 40, 88, 64, 96, 54, 78, 36, 82, 60, 44, 92, 68, 38, 76, 52, 30, 58, 42, 26];

export default function LandingPage() {
  return (
    <LandingChoreo>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SOFTWARE_JSON_LD) }}
      />
      <div className="min-h-[100dvh] bg-canvas text-ink-primary">
        {/* Sticky Graphite Header */}
        <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-5 sm:px-8">
            <Link href="/" className="flex items-center gap-2.5" aria-label="DevPilot AI Home">
              <DevPilotLogo variant="dark" size="sm" />
              <span className="hidden rounded-badge border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle sm:inline">
                v4.0
              </span>
            </Link>

            <nav className="flex items-center gap-5 sm:gap-7" aria-label="Landing navigation">
              <a
                href="#modules"
                className="hidden text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary sm:inline"
              >
                Modules
              </a>
              <a
                href="#method"
                className="hidden text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary sm:inline"
              >
                Method
              </a>
              <a
                href="#faq"
                className="hidden text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary md:inline"
              >
                FAQ
              </a>
              <a
                href="https://github.com/UdeepChowdary/DevPilot_AI"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary sm:inline-flex"
              >
                <Star className="h-3.5 w-3.5 text-coral" />
                GitHub
              </a>
              <Link
                href="/auth"
                className="text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary"
              >
                Sign in
              </Link>
              <Link
                href="/app/dashboard"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-control bg-[#FAFAFA] px-4 text-xs font-semibold text-[#09090B] transition-all hover:bg-[#E4E4E7] active:translate-y-[1px]"
              >
                Get Started
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </nav>
          </div>
        </header>

        <main id="main-content">
          {/* ── 1. ARCHITECTURAL SHOWSTOPPER HERO ────────────────────────── */}
          <section className="relative overflow-hidden border-b border-line pb-16 pt-12 sm:pt-16 lg:pb-24">
            {/* Masked architectural dot-grid & subtle warm horizon lighting */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 console-grid opacity-70 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_15%,#000_25%,transparent_100%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_55%_40%_at_30%_0%,rgba(224,109,83,0.08),transparent_72%)]"
            />

            <div className="relative mx-auto max-w-[1320px] px-5 sm:px-8">
              {/* Top Asymmetric 12-Col Editorial Grid */}
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end lg:gap-8">
                {/* Left 8 Columns: Monumental Statement + Inline Brand Punctuation */}
                <div className="lg:col-span-8">
                  <div
                    data-hero-stagger
                    className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-secondary"
                  >
                    <span className="h-[2px] w-5 bg-coral" aria-hidden="true" />
                    <span>Build. Prepare. Get Hired.</span>
                  </div>

                  <h1
                    data-hero-stagger
                    className="mt-6 font-display text-[clamp(2.7rem,6.3vw,5.2rem)] font-bold leading-[0.95] tracking-[-0.042em] text-ink-primary text-balance"
                  >
                    Your Career Copilot
                    <br className="hidden sm:block" /> for{" "}
                    <span
                      aria-hidden="true"
                      className="mx-1 hidden -translate-y-[0.06em] items-center justify-center rounded-[12px] border border-line-strong bg-surface px-3 py-2 align-middle sm:inline-flex"
                    >
                      <DevPilotSymbol size={34} color="#FAFAFA" accentTail="#E06D53" />
                    </span>{" "}
                    <span className="text-coral">Engineering</span> Success.
                  </h1>

                  <p
                    data-hero-stagger
                    className="mt-6 max-w-[54ch] text-base leading-[1.68] text-ink-secondary text-pretty sm:text-lg"
                  >
                    Build your skills, strengthen your engineering portfolio, master interviews and
                    track your placement readiness — all in one intelligent workspace.
                  </p>

                  <div
                    data-hero-stagger
                    className="mt-8 flex flex-wrap items-center gap-5"
                  >
                    <Link
                      href="/app/dashboard"
                      className="inline-flex min-h-[48px] items-center gap-2.5 rounded-control bg-[#FAFAFA] px-7 text-sm font-semibold text-[#09090B] transition-all hover:bg-[#E4E4E7] active:translate-y-[1px]"
                    >
                      Get Started
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <a
                      href="#modules"
                      className="inline-flex min-h-[44px] items-center gap-1.5 border-b border-line-strong pb-0.5 text-sm font-medium text-ink-primary transition-colors hover:border-coral hover:text-coral"
                    >
                      Explore Features
                    </a>
                  </div>
                </div>

                {/* Right 4 Columns: Architectural Module Launcher Rail */}
                <aside
                  data-hero-stagger
                  aria-label="Quick module access"
                  className="hidden lg:col-span-4 lg:block"
                >
                  <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle">
                    <span>Five Core Modules</span>
                    <span className="text-coral">v4.0</span>
                  </div>
                  <div className="divide-y divide-line border-y border-line">
                    {[
                      { num: "01", label: "Resume Analyzer", tag: "ATS + Diff", href: "/app/resume" },
                      { num: "02", label: "GitHub Analyzer", tag: "Deep Scan", href: "/app/github" },
                      { num: "03", label: "Mock Interview", tag: "Focus Room", href: "/app/interview" },
                      { num: "04", label: "LeetCode Coach", tag: "Python AST", href: "/app/leetcode" },
                      { num: "05", label: "Placement ERS", tag: "Pipeline", href: "/app/dashboard" },
                    ].map((m) => (
                      <Link
                        key={m.num}
                        href={m.href}
                        className="group flex items-center justify-between gap-3 py-3 text-sm transition-colors hover:bg-surface/60 hover:px-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-[11px] text-ink-subtle transition-colors group-hover:text-coral">
                            {m.num}
                          </span>
                          <span className="truncate font-medium text-ink-secondary transition-colors group-hover:text-ink-primary">
                            {m.label}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono text-[10px] text-ink-subtle">{m.tag}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-ink-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-coral" />
                        </div>
                      </Link>
                    ))}
                  </div>
                </aside>
              </div>

              {/* Machined Double-Bezel Interactive Console Stage */}
              <div
                data-hero-stagger
                className="horizon-edge mt-12 rounded-[16px] border border-line-strong bg-[#0C0C10]/95 p-2 shadow-[0_36px_96px_-24px_rgba(0,0,0,0.92)] sm:mt-14 sm:p-2.5"
              >
                <LandingHeroSpecimen />

                {/* Bottom Console Status Dock */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-control border border-line-subtle bg-canvas/80 px-4 py-2.5 font-mono text-[10px] text-ink-subtle sm:text-[11px]">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                      <span className="h-1.5 w-1.5 rounded-full bg-status-strong" />
                      Offline-first deterministic core
                    </span>
                    <span className="hidden text-line-strong sm:inline">·</span>
                    <span>Browser-only BYOK privacy</span>
                  </div>
                  <span className="text-coral">Zero fabricated metrics</span>
                </div>
              </div>
            </div>
          </section>

          {/* ── 2. ASYMMETRIC 12-COL ENGINEERING BENTO ──────────────────── */}
          <section id="modules" className="border-b border-line py-20 lg:py-28">
            <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
              <div data-scroll-band className="mb-12 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                <div className="max-w-2xl">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-coral">
                    Five Modules · One Readiness Score
                  </p>
                  <h2 className="mt-2.5 font-display text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-ink-primary sm:text-5xl text-balance">
                    Every signal recruiters check, in one console.
                  </h2>
                </div>
                <p className="max-w-[38ch] text-sm text-ink-secondary">
                  Each module is purpose-built for its workflow — no repetitive template clones.
                </p>
              </div>

              <div data-scroll-band className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* 01 Resume Analyzer (7 cols) */}
                <div className="group flex flex-col justify-between rounded-panel border border-line bg-surface p-6 transition-colors hover:border-line-strong lg:col-span-7">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-coral">
                        01 · Resume Analyzer
                      </span>
                      <StatusBadge tone="baseline">Document Studio</StatusBadge>
                    </div>
                    <h3 className="mt-3 font-display text-2xl font-semibold tracking-[-0.02em] text-ink-primary">
                      Separates skills you listed from skills you proved.
                    </h3>
                    <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-ink-secondary">
                      Split-pane section parser, canonical skill alias graph (k8s ↔ Kubernetes), JD
                      requirement tiers, and honest before/after bullet rewrites.
                    </p>
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-control border border-line bg-canvas p-3.5">
                      <div className="font-mono text-[10px] uppercase text-ink-subtle">Original</div>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                        Worked on backend APIs and helped deploy services to Docker.
                      </p>
                      <div className="mt-2.5 flex gap-1.5">
                        <StatusBadge tone="critical">Weak verb</StatusBadge>
                        <StatusBadge tone="critical">No metric</StatusBadge>
                      </div>
                    </div>
                    <div className="rounded-control border border-coral/35 bg-coral-muted p-3.5">
                      <div className="font-mono text-[10px] uppercase text-coral">Grounded Rewrite</div>
                      <p className="mt-1.5 text-xs font-medium leading-relaxed text-ink-primary">
                        Engineered REST APIs containerized with Docker{" "}
                        <span className="font-mono text-[10px] text-coral">[add measured impact]</span>.
                      </p>
                      <div className="mt-2.5">
                        <StatusBadge tone="strong">Zero fake %</StatusBadge>
                      </div>
                    </div>
                  </div>

                  <Link
                    href="/app/resume"
                    className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink-primary transition-colors hover:text-coral"
                  >
                    Launch Resume Studio <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* 02 GitHub Analyzer (5 cols) */}
                <div className="flex flex-col justify-between rounded-panel border border-line bg-surface p-6 transition-colors hover:border-line-strong lg:col-span-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ice">
                        02 · GitHub Analyzer
                      </span>
                      <StatusBadge tone="neutral">Deep Scan</StatusBadge>
                    </div>
                    <h3 className="mt-3 font-display text-2xl font-semibold tracking-[-0.02em] text-ink-primary">
                      Reads inside repos, not just stars.
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      Scans file trees for tests, CI/CD, Docker manifests, README depth, and exact
                      default-branch commit counts via GitHub Link headers.
                    </p>
                  </div>

                  <div className="mt-6 space-y-2.5 rounded-control border border-line bg-canvas p-4 font-mono text-xs">
                    {[
                      ["Tests Suite", "Detected", "strong"],
                      ["CI/CD Workflows", ".github/workflows", "warn"],
                      ["Commit History", "Exact Link header", "cobalt"],
                      ["Language Binding", "Verified per repo", "strong"],
                    ].map(([k, v, tone]) => (
                      <div key={k} className="flex items-center justify-between gap-2">
                        <span className="text-ink-secondary">{k}</span>
                        <StatusBadge tone={tone as "strong" | "warn" | "cobalt"}>{v}</StatusBadge>
                      </div>
                    ))}
                  </div>

                  <Link
                    href="/app/github"
                    className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink-primary transition-colors hover:text-coral"
                  >
                    Inspect Portfolio <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* 03 AI Mock Interview (5 cols) */}
                <div className="flex flex-col justify-between rounded-panel border border-line bg-surface p-6 transition-colors hover:border-line-strong lg:col-span-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-coral">
                        03 · Mock Interview
                      </span>
                      <StatusBadge tone="neutral">Focus Room</StatusBadge>
                    </div>
                    <h3 className="mt-3 font-display text-2xl font-semibold tracking-[-0.02em] text-ink-primary">
                      Practise out loud with adaptive probing.
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      Calm distraction-free room with elapsed timer, webm/opus audio recording,
                      rubric scoring, and follow-up probes targeting missed concepts.
                    </p>
                  </div>

                  <div className="mt-6 rounded-control border border-line bg-canvas p-4">
                    <div className="mb-3 flex items-center justify-between font-mono text-[10px] text-ink-subtle">
                      <span className="flex items-center gap-1.5 text-coral">
                        <span className="h-1.5 w-1.5 rounded-full bg-coral" />
                        Live Audio Monitor
                      </span>
                      <span>webm/opus · 32 kbps</span>
                    </div>
                    <div className="flex h-12 items-center gap-[3px]" aria-hidden="true">
                      {WAVE_BARS.map((h, i) => (
                        <span
                          key={i}
                          className="flex-1 rounded-sm bg-gradient-to-t from-coral/60 to-coral"
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                  </div>

                  <Link
                    href="/app/interview"
                    className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink-primary transition-colors hover:text-coral"
                  >
                    Enter Interview Room <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* 04 LeetCode Coach & AST Lab (7 cols) */}
                <div className="flex flex-col justify-between rounded-panel border border-line bg-surface p-6 transition-colors hover:border-line-strong lg:col-span-7">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ice">
                        04 · LeetCode Coach &amp; AST Lab
                      </span>
                      <StatusBadge tone="neutral">
                        <Terminal className="h-3 w-3" /> AST Engine
                      </StatusBadge>
                    </div>
                    <h3 className="mt-3 font-display text-2xl font-semibold tracking-[-0.02em] text-ink-primary">
                      Real static complexity analysis, zero regex guessing.
                    </h3>
                    <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-ink-secondary">
                      Live GraphQL contest &amp; 30-day recency telemetry paired with a line-numbered
                      Python <code className="font-mono text-ink-primary">ast.NodeVisitor</code>{" "}
                      complexity editor.
                    </p>
                  </div>

                  <div className="mt-6 overflow-hidden rounded-control border border-line bg-codebg">
                    <div className="flex items-center justify-between border-b border-line bg-sidebar px-3.5 py-2 font-mono text-[10px] text-ink-subtle">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-coral" />
                        solution.py
                      </span>
                      <span className="text-status-warn">Anti-pattern flagged</span>
                    </div>
                    <div className="flex font-mono text-xs leading-relaxed">
                      <div className="select-none border-r border-line-subtle px-3 py-3.5 text-right text-[11px] text-ink-subtle">
                        <div>1</div>
                        <div>2</div>
                        <div>3</div>
                        <div>4</div>
                      </div>
                      <pre className="overflow-x-auto p-3.5 text-ink-primary">
{`def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)`}
                      </pre>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-elevated/40 px-4 py-2.5 font-mono text-[11px]">
                      <span className="text-status-critical">Detected: O(2^N) · Unmemoized branching</span>
                      <span className="text-status-strong">Fix: @lru_cache → O(N)</span>
                    </div>
                  </div>

                  <Link
                    href="/app/leetcode"
                    className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink-primary transition-colors hover:text-coral"
                  >
                    Open AST Lab <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* 05 Full-Width Placement Readiness Command Centre (12 cols) */}
                <div className="horizon-edge grid grid-cols-1 items-center gap-8 rounded-panel border border-line bg-surface p-6 sm:p-8 lg:col-span-12 lg:grid-cols-12">
                  <div className="lg:col-span-6">
                    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-coral">
                      05 · Placement Readiness Command Centre
                    </span>
                    <h3 className="mt-3 font-display text-3xl font-semibold leading-[1.1] tracking-[-0.025em] text-ink-primary sm:text-4xl">
                      Track readiness, execute sprints, manage every offer.
                    </h3>
                    <p className="mt-4 max-w-[52ch] text-sm leading-relaxed text-ink-secondary">
                      Every module feeds into your unified 4-pillar Engineering Readiness Score.
                      Compare against Tier-1 benchmarks, run a dynamic 4-week sprint checklist,
                      manage applications in Kanban or responsive Table view, and export executive
                      PDF dossiers.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                      <Link
                        href="/app/dashboard"
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-control bg-[#FAFAFA] px-5 text-xs font-semibold text-[#09090B] transition-all hover:bg-[#E4E4E7]"
                      >
                        Open Placement Dashboard
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href="/app/dashboard#pipeline"
                        className="inline-flex min-h-[42px] items-center rounded-control border border-line-strong bg-elevated px-4 text-xs font-medium text-ink-primary transition-colors hover:border-coral/50"
                      >
                        View Pipeline Board
                      </Link>
                    </div>
                  </div>
                  <div className="lg:col-span-6">
                    <LandingPreviewCard />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ── 3. HONESTY CONTRAST TABLE ───────────────────────────────── */}
          <section id="method" className="border-b border-line bg-sidebar py-20 lg:py-24">
            <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
              <div data-scroll-band className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-coral">
                    Why Engineers Switch
                  </p>
                  <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.12] tracking-[-0.025em] text-ink-primary sm:text-4xl text-balance">
                    Built for real technical screens, not vanity scores.
                  </h2>
                  <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-ink-secondary">
                    Every score traces directly back to verifiable engineering artifacts — never
                    invented numbers or hidden prompt fluff.
                  </p>
                </div>

                <div className="lg:col-span-8">
                  <div className="overflow-hidden rounded-panel border border-line bg-surface">
                    <div className="grid grid-cols-12 border-b border-line bg-canvas px-5 py-3 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
                      <span className="col-span-3">Signal</span>
                      <span className="col-span-4">Typical AI tool</span>
                      <span className="col-span-5 text-coral">DevPilot AI</span>
                    </div>
                    <div className="divide-y divide-line-subtle">
                      {CONTRAST_ROWS.map((row) => (
                        <div
                          key={row.area}
                          className="grid grid-cols-1 gap-2 px-5 py-4 text-xs sm:grid-cols-12 sm:gap-4"
                        >
                          <div className="font-medium text-ink-primary sm:col-span-3">
                            {row.area}
                          </div>
                          <div className="flex items-start gap-2 text-ink-subtle sm:col-span-4">
                            <Minus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-critical" />
                            <span>{row.typical}</span>
                          </div>
                          <div className="flex items-start gap-2 text-ink-primary sm:col-span-5">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-strong" />
                            <span>{row.devpilot}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ── 4. THREE-STEP WORKFLOW STRIP ────────────────────────────── */}
          <section className="border-b border-line py-20">
            <div data-scroll-band className="mx-auto max-w-[1320px] px-5 sm:px-8">
              <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
                {WORKFLOW_STEPS.map((step) => (
                  <div key={step.num} className="border-t border-line-strong pt-5">
                    <span className="font-mono text-xs font-semibold text-coral tabular-nums">
                      Step {step.num}
                    </span>
                    <h3 className="mt-3 font-display text-xl font-semibold leading-snug text-ink-primary">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 max-w-[38ch] text-sm leading-relaxed text-ink-secondary">
                      {step.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── 5. INTERACTIVE ACCESSIBLE FAQ ───────────────────────────── */}
          <section id="faq" className="mx-auto max-w-[1320px] px-5 py-24 sm:px-8">
            <div data-scroll-band className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-coral">FAQ</p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
                  Straight answers before you start.
                </h2>
              </div>
              <div className="divide-y divide-line border-y border-line lg:col-span-8">
                {FAQS.map((item, idx) => (
                  <details key={item.q} className="faq-item group py-5" open={idx === 0}>
                    <summary className="flex items-center justify-between gap-4 font-display text-sm font-semibold text-ink-primary transition-colors hover:text-coral sm:text-base">
                      <span>{item.q}</span>
                      <ChevronDown className="faq-chevron h-4 w-4 shrink-0 text-ink-subtle transition-transform duration-200" />
                    </summary>
                    <p className="mt-3 max-w-[64ch] text-sm leading-relaxed text-ink-secondary">
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          {/* ── 6. CLOSING LAUNCH BAND ──────────────────────────────────── */}
          <section className="border-t border-line bg-sidebar py-20 lg:py-24">
            <div data-scroll-band className="mx-auto max-w-[1320px] px-5 sm:px-8">
              <div className="horizon-edge flex flex-col items-start justify-between gap-8 rounded-panel border border-line bg-surface p-8 sm:p-12 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-coral">
                    Build. Prepare. Get Hired.
                  </p>
                  <h2 className="mt-3 font-display text-3xl font-bold leading-[1.06] tracking-[-0.03em] text-ink-primary sm:text-5xl text-balance">
                    Stop guessing where you stand.
                  </h2>
                  <p className="mt-3 max-w-[54ch] text-sm leading-relaxed text-ink-secondary sm:text-base">
                    Open the console immediately in offline guest mode — no credit card, no mandatory
                    API key, and zero fabricated metrics.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <Link
                    href="/app/dashboard"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-control bg-[#FAFAFA] px-6 text-sm font-semibold text-[#09090B] transition-all hover:bg-[#E4E4E7] active:translate-y-[1px]"
                  >
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/auth"
                    className="inline-flex min-h-[46px] items-center rounded-control border border-line-strong bg-elevated px-5 text-sm font-medium text-ink-primary transition-colors hover:border-coral/50"
                  >
                    Sign in to sync
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* Minimal Footer */}
        <footer className="border-t border-line bg-canvas">
          <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-5 px-5 py-9 text-xs text-ink-subtle sm:flex-row sm:px-8">
            <div className="flex items-center gap-3">
              <DevPilotLogo variant="dark" size="sm" />
              <span className="font-mono text-[11px]">v4.0.0</span>
              <span className="hidden text-line-strong sm:inline">·</span>
              <a
                href="https://github.com/UdeepChowdary/DevPilot_AI"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-secondary transition-colors hover:text-coral"
              >
                <Star className="h-3 w-3 text-coral" />
                Star on GitHub
              </a>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 font-mono text-[11px]">
              <Link href="/features/resume-analyzer" className="transition-colors hover:text-coral">Resume Analyzer</Link>
              <Link href="/features/github-analyzer" className="transition-colors hover:text-coral">GitHub Analyzer</Link>
              <Link href="/features/leetcode-analyzer" className="transition-colors hover:text-coral">LeetCode Analyzer</Link>
              <Link href="/features/mock-interview" className="transition-colors hover:text-coral">Mock Interview</Link>
              <Link href="/app/dashboard" className="transition-colors hover:text-coral">Dashboard</Link>
              <Link href="/privacy" className="transition-colors hover:text-coral">Privacy</Link>
              <Link href="/app/settings" className="transition-colors hover:text-coral">Settings</Link>
            </div>
          </div>
        </footer>
      </div>
    </LandingChoreo>
  );
}
