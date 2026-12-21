/**
 * Explicitly labelled illustrative DEMO payloads for recruiters & external visitors.
 * Never loaded automatically; only injected when a user explicitly clicks "Try Demo".
 * Every demo object sets `_isDemo: true` so the UI clearly renders a "DEMO DATA" badge.
 */

export const DEMO_RESUME_PAYLOAD = {
  _isDemo: true,
  filename: "demo_swe_resume.pdf",
  word_count: 468,
  engine_used: "Deterministic (Demo)",
  jd_provided: true,
  resume_text:
    "DEMO RESUME — Illustrative Example\n\nEXPERIENCE\nSoftware Engineering Intern — Example Labs\n• Engineered a FastAPI microservice serving student analytics with PostgreSQL indexing.\n• Worked on React dashboard views and helped connect REST endpoints.\n\nPROJECTS\nTaskFlow API — Python, FastAPI, Docker, PostgreSQL\n• Built JWT-authenticated task scheduler with pytest unit coverage and GitHub Actions CI.\n\nSKILLS\nPython, TypeScript, React, FastAPI, PostgreSQL, Docker, Kubernetes, Redis, Git",
  sections: {
    summary:
      "Final-year computer science student focused on backend APIs, distributed systems fundamentals, and full-stack TypeScript web applications.",
    skills:
      "Languages: Python, TypeScript, SQL\nFrameworks: FastAPI, Next.js, React\nInfrastructure: Docker, Kubernetes, Redis, PostgreSQL, GitHub Actions, Git",
    experience:
      "Software Engineering Intern · Example Labs (Demo)\n• Engineered a FastAPI microservice serving student analytics with PostgreSQL composite indexing.\n• Worked on React dashboard views and helped connect REST endpoints to backend services.",
    projects:
      "TaskFlow API (Python, FastAPI, Docker, PostgreSQL)\n• Built JWT-authenticated task scheduler with automated pytest coverage and GitHub Actions CI.\n• Containerized API and worker services using multi-stage Dockerfiles for reproducible builds.",
    education:
      "B.Tech in Computer Science & Engineering (Illustrative Demo Entry)\nRelevant Coursework: Operating Systems, DBMS, Computer Networks, Algorithms",
    certifications:
      "AWS Cloud Practitioner Foundations (Demo Placeholder)\nPostman API Fundamentals Student Expert (Demo Placeholder)",
  },
  ats: {
    total: 76,
    breakdown: [
      { label: "Formatting & Structure", score: 17, max: 20 },
      { label: "Section Completeness", score: 18, max: 20 },
      { label: "Action Verbs & Impact", score: 14, max: 20 },
      { label: "Skill Evidence Ratio", score: 13, max: 20 },
      { label: "JD Keyword Alignment", score: 14, max: 20 },
    ],
    strengths: [
      "Clean single-column section hierarchy detected across 6 distinct sections.",
      "Core backend stack (Python, FastAPI, PostgreSQL, Docker) verified inside Experience/Projects.",
      "Testing and CI practices explicitly referenced in project bullets.",
    ],
    weaknesses: [
      "Kubernetes and Redis are listed in Skills but have zero bullet-level project evidence.",
      "Several bullets lack measured numeric outcomes (latency, throughput, or adoption).",
      "One bullet opens with passive phrasing ('Worked on').",
    ],
    skill_verification: {
      proven_skills: ["python", "fastapi", "postgresql", "react", "docker", "git", "github actions"],
      claimed_only_skills: ["kubernetes", "redis", "typescript"],
      evidence_ratio: 0.7,
    },
    jd_tiers: {
      matched_required: ["python", "fastapi", "postgresql", "docker", "rest apis"],
      missing_required: ["redis"],
      matched_preferred: ["github actions", "react"],
      missing_preferred: ["kubernetes", "prometheus"],
      required_match_rate: 0.83,
      has_explicit_tiers: true,
    },
    bullet_audits: [
      {
        bullet: "Worked on React dashboard views and helped connect REST endpoints to backend services.",
        score: 38,
        grade: "Weak",
        has_action_verb: false,
        has_tech: true,
        has_scope: true,
        has_metric: false,
        matched_skills: ["react", "rest"],
        fix_hint: "Replace 'Worked on' with a strong engineering verb and add a real measured outcome.",
      },
      {
        bullet: "Engineered a FastAPI microservice serving student analytics with PostgreSQL composite indexing.",
        score: 74,
        grade: "Moderate",
        has_action_verb: true,
        has_tech: true,
        has_scope: true,
        has_metric: false,
        matched_skills: ["fastapi", "postgresql"],
        fix_hint: "Add query latency reduction (ms) or request volume if measured.",
      },
      {
        bullet: "Built JWT-authenticated task scheduler with automated pytest coverage and GitHub Actions CI.",
        score: 82,
        grade: "Strong",
        has_action_verb: true,
        has_tech: true,
        has_scope: true,
        has_metric: false,
        matched_skills: ["pytest", "github actions"],
        fix_hint: "Strong engineering signal — optionally include test count or pass rate.",
      },
    ],
  },
  keywords: {
    matched: ["python", "fastapi", "postgresql", "docker", "react", "github actions", "rest apis"],
    missing: ["redis", "kubernetes", "prometheus"],
    match_rate: 0.7,
    resume_keywords: ["python", "fastapi", "postgresql", "docker", "react", "typescript", "redis", "kubernetes"],
    jd_tiers: {
      matched_required: ["python", "fastapi", "postgresql", "docker", "rest apis"],
      missing_required: ["redis"],
      matched_preferred: ["github actions", "react"],
      missing_preferred: ["kubernetes", "prometheus"],
      required_match_rate: 0.83,
      has_explicit_tiers: true,
    },
  },
  enhanced_bullets: [
    {
      original: "Worked on React dashboard views and helped connect REST endpoints to backend services.",
      enhanced:
        "Developed React dashboard views integrated with REST APIs and backend services [add measured impact: load time, users, or endpoints].",
      has_metric: false,
      mode_used: "demo_honest_mode",
      explanation: "Upgraded passive opener while refusing to fabricate percentages.",
    },
    {
      original: "Engineered a FastAPI microservice serving student analytics with PostgreSQL composite indexing.",
      enhanced:
        "Engineered a FastAPI analytics microservice utilizing PostgreSQL composite indexing [add measured impact: p95 latency or req/sec].",
      has_metric: false,
      mode_used: "demo_honest_mode",
      explanation: "Preserved exact technical stack and marked missing latency metric.",
    },
    {
      original: "Built JWT-authenticated task scheduler with automated pytest coverage and GitHub Actions CI.",
      enhanced:
        "Architected a JWT-authenticated task scheduler backed by pytest coverage and automated GitHub Actions CI pipelines.",
      has_metric: false,
      mode_used: "demo_honest_mode",
      explanation: "Strong verb and clear testing/CI proof already present.",
    },
  ],
};

export const DEMO_GITHUB_PAYLOAD = {
  _isDemo: true,
  data: {
    profile: {
      login: "demo-engineer",
      name: "Demo Portfolio (Illustrative)",
      bio: "Example portfolio loaded so recruiters can explore GitHub diagnostics without rate limits.",
      followers: 24,
    },
    language_bytes: {
      Python: 64200,
      TypeScript: 41800,
      JavaScript: 19400,
      SQL: 7200,
      Dockerfile: 2100,
    },
    stats: {
      original_repo_count: 6,
      forked_repo_count: 1,
      total_stars: 18,
      total_forks: 4,
    },
    deep_inspection_status: "complete",
  },
  audit: {
    total_score: 79,
    grade: "B+",
    verdict:
      "Illustrative Demo: Solid backend fundamentals with automated testing and Docker manifests present. Adding GitHub Actions CI across all flagship repos lifts engineering credibility.",
    deep_inspection_status: "complete",
    dimensions: {
      hygiene: { score: 17, max: 20, label: "Repository Hygiene" },
      engineering: { score: 16, max: 20, label: "Tests & CI/CD Signals" },
      documentation: { score: 16, max: 20, label: "README Depth" },
      cadence: { score: 15, max: 20, label: "Iterative Commit Cadence" },
      impact: { score: 15, max: 20, label: "Stars, Demos & Diversity" },
    },
    green_flags: [
      "Automated test suites detected inside 2 flagship repositories.",
      "Exact Link-header commit history shows iterative multi-week development (no single-commit dumps).",
      "Dockerfiles and dependency manifests clearly specify reproducible builds.",
    ],
    red_flags: [
      "1 visible frontend repository lacks automated tests and CI workflows.",
      "2 repositories are missing a live demo homepage URL or license.",
    ],
    action_checklist: [
      { task: "Add a GitHub Actions pytest workflow (.github/workflows/ci.yml) to flagship Python repos.", impact: "High", effort: "Low" },
      { task: "Add Vitest / Playwright smoke tests to algo-visualizer-demo.", impact: "High", effort: "Medium" },
      { task: "Add MIT LICENSE and concise architecture diagrams to top READMEs.", impact: "Medium", effort: "Low" },
    ],
    repo_audits: [
      {
        name: "taskflow-api-demo",
        html_url: "https://github.com/UdeepChowdary/DevPilot_AI",
        description: "Illustrative FastAPI task scheduler with PostgreSQL, JWT auth, pytest suite, and Docker support.",
        language: "Python",
        stars: 11,
        forks: 2,
        has_description: true,
        has_license: true,
        has_homepage: true,
        has_topics: true,
        homepage: null,
        health_score: 91,
        deep_inspected: true,
        updated_at: "2026-12-10",
        suggestions: ["Add GitHub Actions CI matrix across Python 3.12 and 3.13."],
        engineering_signals: {
          deep_inspected: true,
          has_tests: true,
          has_ci: true,
          has_container_or_deploy: true,
          has_dependency_manifest: true,
          readme_score: 94,
          commit_count_total: 42,
          commit_count_is_exact: true,
          active_days_span: 58,
          is_single_commit_dump: false,
        },
      },
      {
        name: "algo-visualizer-demo",
        html_url: "https://github.com/UdeepChowdary/DevPilot_AI",
        description: "Illustrative interactive pathfinding and sorting visualizer written in JavaScript.",
        language: "JavaScript",
        stars: 5,
        forks: 1,
        has_description: true,
        has_license: false,
        has_homepage: true,
        has_topics: true,
        homepage: null,
        health_score: 68,
        deep_inspected: true,
        updated_at: "2026-11-22",
        suggestions: ["Add unit tests for graph traversal helpers.", "Add LICENSE file."],
        engineering_signals: {
          deep_inspected: true,
          has_tests: false,
          has_ci: false,
          has_container_or_deploy: false,
          has_dependency_manifest: true,
          readme_score: 72,
          commit_count_total: 19,
          commit_count_is_exact: true,
          active_days_span: 24,
          is_single_commit_dump: false,
        },
      },
      {
        name: "metrics-cli-demo",
        html_url: "https://github.com/UdeepChowdary/DevPilot_AI",
        description: "Illustrative TypeScript CLI tool reporting bundle size diffs across git branches.",
        language: "TypeScript",
        stars: 2,
        forks: 1,
        has_description: true,
        has_license: true,
        has_homepage: false,
        has_topics: false,
        homepage: null,
        health_score: 76,
        deep_inspected: true,
        updated_at: "2026-10-15",
        suggestions: ["Add topic tags for discoverability.", "Publish demo GIF in README."],
        engineering_signals: {
          deep_inspected: true,
          has_tests: true,
          has_ci: false,
          has_container_or_deploy: false,
          has_dependency_manifest: true,
          readme_score: 80,
          commit_count_total: 27,
          commit_count_is_exact: true,
          active_days_span: 31,
          is_single_commit_dump: false,
        },
      },
    ],
  },
  critique: {
    ai_engine: "Deterministic (Demo)",
    executive_summary:
      "Illustrative Demo: Portfolio clearly demonstrates real backend engineering discipline in Python/FastAPI alongside clean TypeScript tooling. Primary opportunity is closing CI/test gaps on JavaScript repos.",
    elevator_pitch:
      "I build tested backend APIs and developer tools with Python, FastAPI, PostgreSQL, and TypeScript — emphasizing reproducible containers, clean documentation, and iterative commit history.",
    resume_bullets: [
      {
        repo_name: "taskflow-api-demo",
        language: "Python",
        bullet_xyz:
          "Built a containerized FastAPI task scheduling service in Python with PostgreSQL, automated pytest suite, and GitHub Actions CI across 42 commits.",
        recruiter_tip: "Add real measured p95 latency or request concurrency numbers before submitting.",
      },
      {
        repo_name: "algo-visualizer-demo",
        language: "JavaScript",
        bullet_xyz:
          "Created an interactive JavaScript algorithm visualizer covering pathfinding and sorting workflows with live step playback.",
        recruiter_tip: "Mention strictly JavaScript (never wrong languages) and highlight user interaction design.",
      },
    ],
    interview_talking_points: [
      "Explain why you structured taskflow-api-demo with FastAPI and PostgreSQL instead of a NoSQL store.",
      "Walk through how you kept rendering smooth in algo-visualizer-demo using JavaScript animation frames.",
      "Describe what your CI workflow validates before merging pull requests.",
    ],
    capstone_recommendation:
      "Add an end-to-end distributed rate-limiter or Redis-backed queue example with load-test benchmarks to demonstrate Tier-1 systems readiness.",
  },
  markdown_report:
    "# DevPilot AI — GitHub Portfolio Audit (DEMO DATA)\n\n- Profile: @demo-engineer (Illustrative Example)\n- Portfolio Score: **79 / 100 (B+)**\n- Deep Inspected Repos: 3\n\n> Replace demo mode by entering any public GitHub username above.",
};

export const DEMO_INTERVIEW_SESSION = {
  _isDemo: true,
  total_score: 76,
  grade: "B+",
  verdict:
    "Illustrative Demo: Clear system diagnosis and logical trade-off reasoning. Strengthening quantitative metrics and backpressure failure modes raises this answer into Tier-1 Hire territory.",
  role: "Backend Engineer / Systems",
  company_style: "FAANG / Tier-1 Big Tech (High Bar, Deep Tradeoffs)",
  questions_completed: 2,
  dimensions: {
    technical_depth: { score: 20, max: 25, label: "Technical Depth" },
    structure: { score: 19, max: 25, label: "Structure / STAR" },
    communication: { score: 19, max: 25, label: "Communication" },
    tradeoffs_metrics: { score: 18, max: 25, label: "Tradeoffs & Metrics" },
  },
  all_strengths: [
    "Used EXPLAIN ANALYZE before proposing schema changes or caching.",
    "Distinguished read-heavy vs write-heavy scaling bottlenecks clearly.",
  ],
  all_improvements: [
    "Explicitly state queue backpressure and consumer lag metrics.",
    "Quantify expected improvement targets (e.g., p95 latency or CPU headroom).",
  ],
  evaluations: [
    {
      question_id: 1,
      question:
        "Your PostgreSQL primary hits write saturation during peak load. How do you diagnose and stabilize it?",
      candidate_answer:
        "First I'd inspect pg_stat_activity and EXPLAIN ANALYZE slow write queries, check lock contention and missing/unused indexes, then offload non-critical writes to an async queue while batching inserts.",
      overall_score: 78,
      verdict: "Strong",
      dimension_scores: {
        technical_depth: 20,
        structure: 20,
        communication: 20,
        tradeoffs_metrics: 18,
      },
      strengths: ["Checked EXPLAIN ANALYZE and lock contention first."],
      areas_to_improve: ["Add concrete backpressure / load-shedding guardrails."],
      matched_expectations: ["EXPLAIN ANALYZE", "Async queue offload", "Index audit"],
      missing_expectations: ["Backpressure & consumer lag alerts"],
      ideal_answer:
        "Start by isolating write bottlenecks via pg_stat_statements, lock waits, and WAL pressure. Drop redundant indexes, batch high-frequency writes, offload non-critical work behind bounded queues with backpressure and dead-letter handling, and monitor p95 commit latency and replication lag.",
      ai_engine: "demo_rubric",
    },
    {
      question_id: 2,
      question: "Tell me about a time you resolved a production bug under time pressure.",
      candidate_answer:
        "In a project deployment, API requests timed out under concurrency. I reproduced locally, traced an unclosed database session pool leak, added context-managed pooling, and verified with pytest load checks.",
      overall_score: 74,
      verdict: "Good",
      dimension_scores: {
        technical_depth: 19,
        structure: 18,
        communication: 18,
        tradeoffs_metrics: 19,
      },
      strengths: ["Identified root cause systematically instead of restarting blindly."],
      areas_to_improve: ["Quantify outage window or error-rate drop using STAR Result."],
      matched_expectations: ["Root cause isolation", "Fix + regression test"],
      missing_expectations: ["Post-mortem monitoring alert"],
      ideal_answer:
        "Frame clearly using Situation → Task → Action → Result: impact scope, how you mitigated quickly, root-cause fix, regression test, and monitoring added to prevent recurrence.",
      ai_engine: "demo_rubric",
    },
  ],
};

export const DEMO_LEETCODE_PAYLOAD = {
  _isDemo: true,
  stats: {
    username: "demo-coder",
    ranking: 0,
    is_self_reported: true,
    total_solved: 286,
    easy_solved: 108,
    medium_solved: 146,
    hard_solved: 32,
    submissions_last_30d: 44,
    primary_lang_used: "Python",
    contest: {
      rating: 1795,
      attended_contests: 9,
      top_percentage: 8.4,
    },
  },
  audit: {
    total_score: 77,
    grade: "B+",
    verdict:
      "Illustrative Demo: Well-balanced Medium foundation with consistent 30-day recency. Prioritizing Dynamic Programming and Graph shortest-path patterns unlocks Tier-1 readiness.",
    dimensions: {
      volume: { score: 17, max: 20, label: "Total Problem Volume" },
      difficulty: { score: 16, max: 20, label: "Medium / Hard Depth" },
      coverage: { score: 14, max: 20, label: "8-Pillar Pattern Coverage" },
      consistency: { score: 16, max: 20, label: "30-Day Recency" },
      contest: { score: 14, max: 20, label: "Contest Performance" },
    },
    radar_data: [
      { pillar: "Arrays & Hashing", count: 48, pct: 92 },
      { pillar: "Two Pointers & Sliding Window", count: 34, pct: 84 },
      { pillar: "Binary Search & Divide/Conquer", count: 26, pct: 76 },
      { pillar: "Trees & Binary Search Trees", count: 30, pct: 78 },
      { pillar: "Graphs, BFS & DFS", count: 22, pct: 60 },
      { pillar: "Dynamic Programming & Recursion", count: 18, pct: 46 },
      { pillar: "Heaps & Priority Queues", count: 16, pct: 58 },
      { pillar: "Backtracking & Greedy", count: 20, pct: 64 },
    ],
    strengths: [
      "Strong Arrays, Hashing, and Sliding Window fluency (84–92% benchmark coverage).",
      "Active 30-day submission streak (44 accepted submissions).",
      "Healthy Medium-to-Easy ratio (>1.3x).",
    ],
    blind_spots: [
      "Dynamic Programming coverage is under 50% — prioritize 2D DP and Knapsack variants.",
      "Graph weighted shortest-path (Dijkstra / Union-Find) needs targeted drills.",
    ],
    sub_pattern_coverage: {
      "Hash Map / Prefix Sum": { solved: 28, status: "Strong" },
      "Sliding Window": { solved: 18, status: "Strong" },
      "Binary Search on Answer": { solved: 12, status: "Moderate" },
      "Monotonic Stack": { solved: 7, status: "Moderate" },
      "BFS / Multi-Source": { solved: 11, status: "Moderate" },
      "Dijkstra / Shortest Path": { solved: 2, status: "Blind Spot" },
      "Union-Find (DSU)": { solved: 3, status: "Blind Spot" },
      "1D / 2D DP": { solved: 9, status: "Blind Spot" },
    },
  },
  roadmap: [
    {
      name: "Network Delay Time",
      difficulty: "Medium",
      pillar: "Graphs, BFS & DFS",
      sub_pattern: "Dijkstra / Shortest Path",
      priority_reason: "Closes Graph shortest-path blind spot (2 solved).",
      url: "https://leetcode.com/problems/network-delay-time/",
    },
    {
      name: "Redundant Connection",
      difficulty: "Medium",
      pillar: "Graphs, BFS & DFS",
      sub_pattern: "Union-Find (DSU)",
      priority_reason: "Core DSU cycle-detection pattern.",
      url: "https://leetcode.com/problems/redundant-connection/",
    },
    {
      name: "Longest Common Subsequence",
      difficulty: "Medium",
      pillar: "Dynamic Programming & Recursion",
      sub_pattern: "1D / 2D DP",
      priority_reason: "Lifts weakest pillar (DP at 46% coverage).",
      url: "https://leetcode.com/problems/longest-common-subsequence/",
    },
    {
      name: "Coin Change",
      difficulty: "Medium",
      pillar: "Dynamic Programming & Recursion",
      sub_pattern: "Unbounded Knapsack",
      priority_reason: "High-frequency FAANG/Tier-1 interview problem.",
      url: "https://leetcode.com/problems/coin-change/",
    },
  ],
};
