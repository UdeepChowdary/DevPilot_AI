# Changelog

All notable changes to **DevPilot AI** are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [4.0.2] — 2026-12-22

### Fixed
- **Unified ERS Scoring:** Removed the invented `50`-point baseline padding from the v4 UI via `frontend/src/lib/ers.ts`. Fresh sessions now show `Not scored yet` with a direct `Run Resume Scan` CTA; `1–3/4` completed pillars show the exact same tested-only mean across sidebar, top bar, and dashboard gauge, labeled `X/4 Tested · Partial`.
- **Python AST Loop-Iterable Depth:** Fixed `_visit_for_loop` and `_visit_comprehension` in `utils/leetcode_coach.py` so `node.iter` / `gen.iter` and `target` are evaluated at the enclosing `loop_depth`. `for x in sorted(nums):` now correctly reports `O(N log N)` instead of `O(N^2 log N)` *"Sorting Inside Loop"*.
- **GitHub Rate-Limit Resilience:** Added a 10-minute per-username in-memory cache (`max 128` entries) for unauthenticated public scans in `backend/routers/github.py` (bypassed when a user supplies `X-GitHub-Token`), plus inline `Add Optional PAT` and `Try Demo` actions on rate-limit errors.
- **Session Persistence:** Persisted non-demo module results and active Mock Interview room state (`role`, `contextText`, `phase`, `questions`, `qIdx`, `answers`, `evals`, `followUps`, `session`) in browser `sessionStorage`. Fixed top-level `_isDemo: true` handling on the Mock Interview demo scorecard.

## [4.0.1] — 2026-12-22

### Added
- SEO support: `robots.txt`, `sitemap.xml`, `og-image.png`, canonical URLs, OpenGraph/Twitter cards, and Google Search Console verification for `https://www.devpilotai.app`.
- Explicit **Public Visibility Note** on the GitHub Analyzer clarifying that scores reflect *observable public repositories only*.
- FastAPI per-IP sliding-window rate limiting and security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Cache-Control: no-store`) with CORS preserved on `429` responses.

### Security
- Resolved all 7 Dependabot alerts (`echarts` `6.1.0`, `postcss` `8.5.35` override, `@grpc/grpc-js` `1.13.6` override).
- Added `Strict-Transport-Security`, `Permissions-Policy`, `X-DNS-Prefetch-Control`, and `Content-Security-Policy-Report-Only` headers in `frontend/vercel.json`.

## [4.0.0] — 2026-12-21

### Added
- Full-stack migration to **Next.js 15 App Router + stateless FastAPI** (`frontend/` + `backend/`), deployed on Vercel + Render while preserving all pure-Python engines in `utils/` and legacy Streamlit v3.x (`app.py`, `pages/`).
- Complete Graphite × Coral UI/UX redesign, geometric SVG brand suite, Apache ECharts gauges & radars, collapsible ERS telemetry rail, and `⌘K` Command Bar.
- Clearly labelled 1-click **Demo Mode** (`_isDemo: true`) and offline vs. optional BYOK Gemini capability banners across all 5 modules.
- Firebase Auth + Cloud Firestore sync with strict server-side ID token verification and Demo Mode write guards.
- Lean production Docker image (`ml_mode: "lean"`) with optional `backend/requirements-local-ml.txt`.
