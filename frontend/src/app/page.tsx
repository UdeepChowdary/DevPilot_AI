import Link from "next/link";
import { ArrowRight, ArrowDownRight, Check, Minus } from "lucide-react";
import { LandingChoreo } from "@/components/motion/LandingChoreo";
import { LandingHeroSpecimen } from "@/components/shell/LandingHeroSpecimen";
import { LandingPreviewCard } from "@/components/shell/LandingPreviewCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DevPilotLogo } from "@/components/brand/DevPilotLogo";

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
    title: "Ingest real engineering artifacts",
    body: "Upload a PDF, DOCX, or TXT resume, pass a public GitHub handle or LeetCode username, and optionally attach a browser-only Gemini key.",
  },
  {
    num: "02",
    title: "Verify every claim against evidence",
    body: "Five stateless FastAPI engines cross-check listed skills against project bullets, inspect repo trees, parse Python ASTs, and score answers against rubrics.",
  },
  {
    num: "03",
    title: "Execute a grounded 4-week sprint",
    body: "Review your unified Engineering Readiness Score, close real benchmark gaps, track live applications in Kanban or Table view, and export PDF dossiers.",
  },
];

const ARCHITECTURE_PILLARS = [
  {
    label: "Offline-first core",
    title: "Works without an API key",
    body: "ATS scoring, skill verification, GitHub tree inspection, Python AST complexity, and rubric evaluation all run deterministically with zero external LLM dependency.",
  },
  {
    label: "BYOK privacy",
    title: "Keys stay in your browser",
    body: "Optional Gemini API keys and GitHub PATs live strictly in sessionStorage and travel per request via headers. Nothing is logged or persisted server-side.",
  },
  {
    label: "Flexible persistence",
    title: "Guest mode or Firestore sync",
    body: "Use every workspace immediately as an offline guest, or sign in with Firebase Auth to synchronize module scores, milestones, and pipelines across devices.",
  },
  {
    label: "Lean cloud footprint",
    title: "Stateless FastAPI backend",
    body: "Heavy local ML packages are separated into an optional requirements file so production API deployments stay lightweight and fast.",
  },
];

const FAQS = [
  {
    q: "Do I need a Gemini API key to use DevPilot AI?",
    a: "No. All five modules run locally with deterministic parsers, AST inspection, and expectation-matched rubrics. Gemini BYOK is optional for LLM bullet rewrites, richer critiques, and spoken audio transcription.",
  },
  {
    q: "Where are my resume, API keys, and GitHub token stored?",
    a: "API keys and optional GitHub PATs are stored only in browser sessionStorage and sent per request via HTTP headers. Resumes are parsed statelessly in memory and never saved unless you explicitly sign in with Firebase.",
  },
  {
    q: "Why does the Application Pipeline start empty?",
    a: "To keep funnel metrics authentic. You add real applications (or import your exported JSON) directly, with an explicit opt-in Load Sample Pipeline button if you want to preview the Kanban board.",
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
    q: "Is the previous Streamlit v3.3 application still in the repo?",
    a: "Yes. app.py and pages/*.py remain intact alongside the Next.js + FastAPI v4.0.0 architecture until full parity verification is completed.",
  },
];

export default function LandingPage() {
  return (
    <LandingChoreo>
      <div className="min-h-[100dvh] bg-canvas text-ink-primary">
        {/* Sticky Obsidian Header */}
        <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
            <Link href="/" className="flex items-center gap-2.5" aria-label="DevPilot AI Home">
              <DevPilotLogo variant="dark" size="sm" />
              <span className="hidden rounded-badge border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle sm:inline">
                v4.0
              </span>
            </Link>

            <nav className="flex items-center gap-5 sm:gap-6" aria-label="Landing navigation">
              <a
                href="#why"
                className="hidden text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary sm:inline"
              >
                Method
              </a>
              <a
                href="#engines"
                className="hidden text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary sm:inline"
              >
                Features
              </a>
              <a
                href="#faq"
                className="hidden text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary md:inline"
              >
                FAQ
              </a>
              <Link
                href="/auth"
                className="text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary"
              >
                Sign in
              </Link>
              <Link
                href="/app/dashboard"
                className="inline-flex h-9 items-center gap-1.5 rounded-control bg-emerald-brand px-4 text-xs font-semibold text-[#090D12] transition-all hover:bg-emerald-hover active:scale-[0.98]"
              >
                Get Started
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </nav>
          </div>
        </header>

        <main id="main-content">
          {/* ── SECTION 1: HERO ─────────────────────────────────────────── */}
          <section className="console-grid relative border-b border-line pb-20 pt-16 sm:pt-24 lg:pb-28">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(66,214,164,0.09),transparent_70%)]"
            />
            <div className="relative mx-auto max-w-6xl px-6">
              <div className="max-w-4xl">
                <div
                  data-hero-stagger
                  className="inline-flex items-center gap-2 rounded-badge border border-line bg-surface px-3 py-1 font-mono text-[11px] text-ink-muted"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-brand" />
                  <span>Build. Prepare. Get Hired.</span>
                </div>

                <h1
                  data-hero-stagger
                  className="mt-6 font-display text-[clamp(2.5rem,5.8vw,4.5rem)] font-bold leading-[1.04] tracking-[-0.03em] text-ink-primary text-balance"
                >
                  Your Career Copilot for{" "}
                  <span className="text-emerald-brand">Engineering Success.</span>
                </h1>

                <p
                  data-hero-stagger
                  className="mt-6 max-w-[60ch] text-base leading-[1.7] text-ink-muted text-pretty sm:text-lg"
                >
                  Build skills, analyse your profile, practise interviews and track your placement
                  readiness — all in one place.
                </p>

                <div
                  data-hero-stagger
                  className="mt-9 flex flex-wrap items-center gap-4"
                >
                  <Link
                    href="/app/dashboard"
                    className="inline-flex h-11 items-center gap-2 rounded-control bg-emerald-brand px-6 text-sm font-semibold text-[#090D12] transition-all hover:bg-emerald-hover active:scale-[0.98]"
                  >
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href="#engines"
                    className="inline-flex h-11 items-center gap-2 rounded-control border border-line-strong bg-surface px-5 text-sm font-medium text-ink-primary transition-colors hover:bg-elevated"
                  >
                    Explore Features
                    <ArrowDownRight className="h-4 w-4 text-emerald-brand" />
                  </a>
                </div>

                <div
                  data-hero-stagger
                  className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-ink-subtle"
                >
                  <span>5 engineering modules</span>
                  <span className="hidden text-line-strong sm:inline">/</span>
                  <span>Deterministic offline-first core</span>
                  <span className="hidden text-line-strong sm:inline">/</span>
                  <span>Zero fabricated metrics</span>
                </div>
              </div>

              {/* Interactive Multi-Tab Product Preview */}
              <div data-hero-stagger className="mt-14 sm:mt-16">
                <LandingHeroSpecimen />
              </div>
            </div>
          </section>

          {/* ── SECTION 2: PRODUCT INTRODUCTION / CONTRAST ──────────────── */}
          <section id="why" className="border-b border-line py-20 lg:py-28">
            <div className="mx-auto max-w-6xl px-6">
              <div data-scroll-band className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-emerald-brand">
                    Evidence-First Engineering
                  </p>
                  <h2 className="mt-3 font-display text-3xl font-semibold leading-[1.12] tracking-[-0.025em] text-ink-primary sm:text-4xl text-balance">
                    Built for real technical screens, not vanity scores.
                  </h2>
                  <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-ink-muted text-pretty">
                    Generic career tools flatter users with invented numbers and vague checklists.
                    Every score in DevPilot AI traces directly back to verifiable engineering input.
                  </p>
                </div>

                <div className="lg:col-span-8">
                  <div className="overflow-hidden rounded-panel border border-line bg-surface shadow-card">
                    <div className="grid grid-cols-12 border-b border-line bg-sidebar px-5 py-3 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-subtle">
                      <span className="col-span-3">Area</span>
                      <span className="col-span-4">Typical AI tool</span>
                      <span className="col-span-5 text-emerald-brand">DevPilot AI</span>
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

          {/* ── SECTION 3: HOW IT WORKS ─────────────────────────────────── */}
          <section className="border-b border-line bg-sidebar py-20">
            <div data-scroll-band className="mx-auto max-w-6xl px-6">
              <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-blue-brand">
                    How It Works
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
                    Three steps from raw profile to placement readiness.
                  </h2>
                </div>
                <span className="font-mono text-xs text-ink-subtle">
                  End-to-end workflow
                </span>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {WORKFLOW_STEPS.map((step) => (
                  <div
                    key={step.num}
                    className="rounded-panel border border-line bg-surface p-6"
                  >
                    <span className="font-mono text-xs font-medium text-emerald-brand tabular-nums">
                      Step {step.num}
                    </span>
                    <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-ink-primary">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-ink-muted text-pretty">
                      {step.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── SECTION 4: FIVE MODULE OVERVIEW ─────────────────────────── */}
          <section id="engines" className="mx-auto max-w-6xl space-y-24 px-6 py-24 lg:space-y-32 lg:py-28">
            {/* Module 01: Resume Analyzer */}
            <div data-scroll-band className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-emerald-brand">
                  01 · Resume Analyzer
                </span>
                <h3 className="mt-3 font-display text-3xl font-semibold leading-[1.12] tracking-[-0.02em] sm:text-4xl">
                  Separates skills you listed from skills you proved.
                </h3>
                <p className="mt-4 text-sm leading-relaxed text-ink-muted text-pretty">
                  Parses PDF, DOCX, and TXT resumes including compound headings and extracurricular
                  sections. Cross-checks every skill against Experience and Project bullets using
                  canonical alias normalization (k8s ↔ Kubernetes, postgres ↔ PostgreSQL).
                </p>
                <Link
                  href="/app/resume"
                  className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-emerald-brand transition-colors hover:text-emerald-hover"
                >
                  Open Resume Analyzer <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="rounded-panel border border-line bg-surface p-6 shadow-card lg:col-span-7">
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <span className="font-mono text-xs text-ink-muted">Skill evidence verification</span>
                  <StatusBadge tone="warn">Illustrative example</StatusBadge>
                </div>
                <div className="mt-4 space-y-4">
                  <div>
                    <div className="mb-2 font-mono text-[11px] text-status-strong">
                      Backed by Experience / Project bullets
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {["python", "fastapi", "postgresql", "react", "docker", "git"].map((s) => (
                        <StatusBadge key={s} tone="strong">{s}</StatusBadge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-2 font-mono text-[11px] text-status-warn">
                      Claimed in Skills only — add concrete bullet proof
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {["kubernetes", "graphql", "redis"].map((s) => (
                        <StatusBadge key={s} tone="warn">{s}</StatusBadge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Module 02: GitHub Profile Analyzer */}
            <div data-scroll-band className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="order-2 rounded-panel border border-line bg-surface p-6 shadow-card lg:order-1 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <span className="font-mono text-xs text-ink-muted">Deep inspection signals</span>
                  <StatusBadge tone="cobalt">Rate-budgeted</StatusBadge>
                </div>
                <div className="mt-3 divide-y divide-line-subtle text-xs">
                  {[
                    ["File tree scan", "Detects tests/, .github/workflows, Dockerfile, manifests"],
                    ["README depth", "Scores architecture, setup, usage, code blocks & diagrams"],
                    ["Commit history", "Fetches up to 100 commits + exact Link-header totals"],
                    ["Recruiter critique", "Uses each repo's real primary language & signals"],
                  ].map(([k, v]) => (
                    <div key={k} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-12 sm:gap-3">
                      <span className="font-mono font-medium text-ink-primary sm:col-span-4">{k}</span>
                      <span className="text-ink-muted sm:col-span-8">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="order-1 lg:order-2 lg:col-span-5">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-blue-brand">
                  02 · GitHub Analyzer
                </span>
                <h3 className="mt-3 font-display text-3xl font-semibold leading-[1.12] tracking-[-0.02em] sm:text-4xl">
                  Reads inside your repositories, not just star counts.
                </h3>
                <p className="mt-4 text-sm leading-relaxed text-ink-muted text-pretty">
                  Distinguishes iteratively built engineering projects from one-day tutorial dumps.
                  Optional browser-only GitHub PAT lifts API limits to 5,000 req/hr.
                </p>
                <Link
                  href="/app/github"
                  className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-blue-brand transition-colors hover:text-ink-primary"
                >
                  Open GitHub Analyzer <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Module 03: LeetCode Coach & AST Lab */}
            <div data-scroll-band className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-emerald-brand">
                  03 · LeetCode Coach &amp; AST Lab
                </span>
                <h3 className="mt-3 font-display text-3xl font-semibold leading-[1.12] tracking-[-0.02em] sm:text-4xl">
                  Static complexity analysis with zero hand-waving.
                </h3>
                <p className="mt-4 text-sm leading-relaxed text-ink-muted text-pretty">
                  Pulls live GraphQL contest ratings, 30-day submission recency, and 8-pillar topic
                  coverage. Paste any Python solution to inspect true loop nesting, logarithmic
                  halving, unmemoized recursion, and anti-patterns via AST.
                </p>
                <Link
                  href="/app/leetcode"
                  className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-emerald-brand transition-colors hover:text-emerald-hover"
                >
                  Open LeetCode Coach <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="overflow-hidden rounded-panel border border-line bg-surface shadow-card lg:col-span-7">
                <div className="flex items-center justify-between border-b border-line bg-sidebar px-4 py-2.5 font-mono text-[11px] text-ink-subtle">
                  <span>solution.py</span>
                  <StatusBadge tone="warn">Anti-pattern flagged</StatusBadge>
                </div>
                <pre className="overflow-x-auto bg-canvas p-5 font-mono text-xs leading-relaxed text-ink-primary">
{`def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)   # 2 self-calls, no @lru_cache`}
                </pre>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-elevated/40 px-5 py-3 font-mono text-xs">
                  <span className="text-status-critical">Detected: O(2^N) · Unmemoized Branching</span>
                  <span className="text-status-strong">Fix: @lru_cache → O(N)</span>
                </div>
              </div>
            </div>

            {/* Modules 04 & 05: Mock Interview + Placement Readiness */}
            <div data-scroll-band className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="order-2 lg:order-1 lg:col-span-6">
                <LandingPreviewCard />
              </div>
              <div className="order-1 lg:order-2 lg:col-span-6">
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-blue-brand">
                  04 &amp; 05 · Mock Interview &amp; Placement Dashboard
                </span>
                <h3 className="mt-3 font-display text-3xl font-semibold leading-[1.12] tracking-[-0.02em] sm:text-4xl">
                  Practise out loud, then track every application to offer.
                </h3>
                <p className="mt-4 text-sm leading-relaxed text-ink-muted text-pretty">
                  Run role-specific technical and behavioral loops in a distraction-free interview
                  room with webm/opus audio recording and adaptive follow-up probes. Feed every
                  score into your unified Engineering Readiness Score, 4-week sprint plan, Kanban /
                  Table pipeline, and executive PDF report.
                </p>
                <div className="mt-6 flex flex-wrap gap-6">
                  <Link
                    href="/app/interview"
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-emerald-brand transition-colors hover:text-emerald-hover"
                  >
                    Open Mock Interview <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/app/dashboard"
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary"
                  >
                    Open Placement Dashboard <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* ── SECTION 5: FEATURE HIGHLIGHTS ───────────────────────────── */}
          <section className="border-y border-line bg-sidebar py-20">
            <div data-scroll-band className="mx-auto max-w-6xl px-6">
              <div className="mb-10 max-w-xl">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-emerald-brand">
                  Engineering &amp; Privacy
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
                  Designed cleanly so you can trust every output.
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {ARCHITECTURE_PILLARS.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-panel border border-line bg-surface p-5"
                  >
                    <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-blue-brand">
                      {item.label}
                    </div>
                    <h3 className="mt-2 font-display text-sm font-semibold text-ink-primary">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-ink-muted">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── SECTION 6: FAQ ──────────────────────────────────────────── */}
          <section id="faq" className="mx-auto max-w-6xl px-6 py-24">
            <div data-scroll-band className="mb-12">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-emerald-brand">
                FAQ
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
                Straight answers before you start.
              </h2>
            </div>
            <div data-scroll-band className="grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2">
              {FAQS.map((item) => (
                <div key={item.q} className="border-t border-line pt-5">
                  <h3 className="font-display text-sm font-semibold text-ink-primary">{item.q}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted text-pretty">{item.a}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ── SECTION 7: FINAL CTA ────────────────────────────────────── */}
          <section className="border-t border-line bg-sidebar py-20 lg:py-24">
            <div data-scroll-band className="mx-auto max-w-4xl px-6 text-center">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-emerald-brand">
                Build. Prepare. Get Hired.
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-ink-primary sm:text-5xl text-balance">
                Ready to see where your engineering profile actually stands?
              </h2>
              <p className="mx-auto mt-4 max-w-[52ch] text-sm leading-relaxed text-ink-muted sm:text-base">
                Launch the console immediately in offline guest mode — no credit card, no mandatory
                API key, and zero fabricated data.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/app/dashboard"
                  className="inline-flex h-11 items-center gap-2 rounded-control bg-emerald-brand px-6 text-sm font-semibold text-[#090D12] transition-all hover:bg-emerald-hover active:scale-[0.98]"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/auth"
                  className="inline-flex h-11 items-center rounded-control border border-line-strong bg-surface px-5 text-sm font-medium text-ink-primary transition-colors hover:bg-elevated"
                >
                  Sign in to sync
                </Link>
              </div>
            </div>
          </section>
        </main>

        {/* ── SECTION 8: FOOTER ───────────────────────────────────────── */}
        <footer className="border-t border-line bg-canvas">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-6 py-9 text-xs text-ink-subtle sm:flex-row">
            <div className="flex items-center gap-3">
              <DevPilotLogo variant="dark" size="sm" />
              <span className="font-mono text-[11px]">v4.0.0</span>
            </div>
            <div className="flex flex-wrap items-center gap-6 font-mono text-[11px]">
              <Link href="/app/resume" className="transition-colors hover:text-emerald-brand">
                Resume
              </Link>
              <Link href="/app/github" className="transition-colors hover:text-emerald-brand">
                GitHub
              </Link>
              <Link href="/app/interview" className="transition-colors hover:text-emerald-brand">
                Interview
              </Link>
              <Link href="/app/leetcode" className="transition-colors hover:text-emerald-brand">
                LeetCode
              </Link>
              <Link href="/app/dashboard" className="transition-colors hover:text-emerald-brand">
                Dashboard
              </Link>
              <Link href="/app/settings" className="transition-colors hover:text-emerald-brand">
                Settings
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </LandingChoreo>
  );
}
