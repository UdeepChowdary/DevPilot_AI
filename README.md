<div align="center">
  <img src="frontend/public/brand/logo-dark.svg" alt="DevPilot AI" width="320" />
</div>

# DevPilot AI

**Evidence-verified resume ATS scoring, deep GitHub portfolio audits, adaptive mock interviews, LeetCode Python AST complexity analysis, and placement pipeline tracking — works 100% offline with zero fabricated metrics.**

No mandatory accounts. No required API keys. Every module includes a clearly labelled 1-click **Demo Mode** so anyone can explore the full experience immediately.

**Live App:** [https://dev-pilot3-ai.vercel.app](https://dev-pilot3-ai.vercel.app)

```powershell
# Backend (FastAPI, Python 3.10+)
pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --reload --port 8000

# Frontend (Next.js 15, Node 20+) — in a second terminal
cd frontend && npm install && npm run dev
# Open http://localhost:3000
```

[![Version](https://img.shields.io/badge/Version-4.0.0-E06D53?style=flat-square)](README.md)
[![Next.js](https://img.shields.io/badge/Next.js-15-09090B?style=flat-square&logo=next.js&logoColor=white)](frontend/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.10%2B-009688?style=flat-square&logo=fastapi&logoColor=white)](backend/)
[![License: MIT](https://img.shields.io/badge/License-MIT-22C55E?style=flat-square)](LICENSE)
[![Tests](https://img.shields.io/badge/Tests-292%20passing-22C55E?style=flat-square)](#testing--verification)

<br />
<p align="center">
  <img src="docs/screenshots/hero.png" alt="DevPilot AI v4.0.0 Hero Console" width="100%" />
</p>
<p align="center">
  <img src="docs/screenshots/bento.png" alt="DevPilot AI Five Core Engineering Modules" width="49%" />
  <img src="docs/screenshots/resume-demo.png" alt="DevPilot AI Resume Analyzer Demo Mode" width="49%" />
</p>

---

## Why This Exists

Most career and "AI resume" tools flatter users with invented percentages (`"boosted efficiency by 32%"`), buzzword-only interview grading, regex complexity guesses, and star-only GitHub scores. **DevPilot AI** traces every score and critique back to verifiable input:

- **Honest bullet auditing:** Flags missing numbers with `[add measured impact]` instead of fabricating metrics.
- **Exact GitHub engineering signals:** Scans file trees for tests, CI/CD, Dockerfiles/manifests, README depth, and exact default-branch commit totals via GitHub `Link` headers.
- **Real Python AST analysis:** Uses `ast.NodeVisitor` (not regex) to catch logarithmic halving loops, sorting-in-loops, and unmemoized recursion.
- **Offline-first + optional BYOK Gemini:** Everything works without an API key; optional Gemini keys and GitHub PATs stay strictly in browser `sessionStorage` and are never stored server-side.
- **Empty-by-default placement pipeline:** Never auto-loads fake offers — with opt-in `Try Demo` toggles across every module.

---

## Modules & AI Capability Matrix

| Module | Route | Offline (No Key Required) | Optional Gemini BYOK Upgrade | Demo |
| :--- | :--- | :--- | :--- | :---: |
| **Resume Analyzer** | `/app/resume` | PDF/DOCX/TXT parser, section mapping, ATS score, skill alias graph, proven-vs-claimed check, rule-based diffs, PDF export | LLM bullet rewrites & tailored wording | `Try Demo` |
| **GitHub Analyzer** | `/app/github` | Portfolio audit, file-tree scan (tests, CI/CD, Docker/manifests), README depth, exact `Link`-header commits, grounded critique, Markdown/PDF export | Richer recruiter critique & tailored talking points | `Try Demo` |
| **AI Mock Interview** | `/app/interview` | Text-based loops, elapsed timer, filler detection, expectation-matched rubric grading, adaptive follow-up probes, PDF export | Spoken `webm/opus` audio transcription & richer feedback *(Recommended)* | `View Demo Scorecard` |
| **LeetCode Coach** | `/app/leetcode` | Live GraphQL stats, contest/30-day recency, 8-pillar radar, sub-pattern grid, adaptive roadmap, line-numbered Python AST editor, PDF export | Cross-language complexity hints & deeper explanations | `Try Demo` |
| **Placement Dashboard** | `/app/dashboard` | Unified ERS gauge, 4-pillar dual-trace radar, milestones, Kanban + responsive Table pipeline (JSON/CSV import/export), PDF dossier | AI-written 4-week executive sprint narrative | `Try Demo Profile` |

Also included:
- **`/`** — Public landing page with asymmetric hero, interactive 4-tab console preview, 12-column module bento, honesty contrast table, and accessible FAQ.
- **`/auth`** — Firebase Authentication (Sign In / Sign Up / Reset) + frictionless Offline Guest Mode.
- **`/app/settings`** — Browser-only BYOK credentials (`sessionStorage`), Cloud Sync status, live `GET /api/v1/health` diagnostics, and session reset.

---

## Full Local Setup

### Prerequisites
- **Node.js 20+** and **npm**
- **Python 3.10+** (`3.12` / `3.13`)
- *(Optional)* [Google Gemini API Key](https://aistudio.google.com/) for cloud AI upgrades
- *(Optional)* [GitHub PAT](https://github.com/settings/tokens) to raise GitHub API limits from 60 to 5,000 req/hr

### Backend (FastAPI)
```powershell
pip install -r backend/requirements.txt
Copy-Item backend/.env.example backend/.env   # Optional; works with defaults
python -m uvicorn backend.main:app --reload --port 8000
```
- Health: `http://127.0.0.1:8000/api/v1/health`
- Docs: `http://127.0.0.1:8000/api/docs`

### Frontend (Next.js 15)
```powershell
cd frontend
npm install
Copy-Item .env.example .env.local             # Defaults to http://localhost:8000
npm run dev
```

### Legacy Streamlit v3.3.0 (kept intact)
```bash
pip install -r requirements.txt
streamlit run app.py
```

---

## Architecture

```text
DevPilot_AI/
├── frontend/                  # Next.js 15 App Router + React 19 + TypeScript + Tailwind CSS
│   ├── public/brand/          # Exact geometric forward-arrow SVG logo suite
│   └── src/
│       ├── app/               # /, /auth, /app/{dashboard,resume,github,interview,leetcode,settings}
│       ├── components/        # Brand, ECharts wrappers, shell (sidebar/topbar/dialog/cmdk), UI primitives
│       └── lib/               # API client, Firebase Web SDK, audio recorder, store, demoData
├── backend/                   # Stateless FastAPI backend wrapping shared utils/
│   ├── main.py                # App entrypoint, CORS, exception handling
│   ├── deps.py                # Firebase ID token verification & BYOK header extraction
│   ├── routers/               # system, resume, github, interview, leetcode, dashboard
│   ├── schemas/               # Pydantic v2 request/response contracts
│   ├── requirements.txt       # Lean cloud dependencies (excludes torch/transformers)
│   ├── Dockerfile             # Portable container build for Render/Railway
│   └── tests/                 # FastAPI endpoint tests
├── utils/                     # Pure-Python domain engines (single source of truth)
├── tests/                     # Core unit & integration pytest suite
├── docs/
│   ├── DESIGN.md              # Monochrome Graphite × Brushed Coral design system spec
│   └── v4-migration-plan.md   # Migration tracker & endpoint parity checklist
├── app.py & pages/            # Untouched Streamlit v3.3.0 application
└── LICENSE                    # MIT License
```

### Design System
Documented in [docs/DESIGN.md](docs/DESIGN.md): Monochrome Graphite (`#09090B` / `#0D0D11` / `#121216`) with crisp `#FAFAFA` primary CTAs, restrained **Brushed Coral (`#E06D53`)** micro-accents, `Space Grotesk` + `DM Sans` + `JetBrains Mono` (`tabular-nums`) + `Michroma` wordmark, and Apache ECharts visualizations.

---

## Security & Privacy

- **Browser-Only BYOK:** Gemini keys and GitHub PATs remain in `sessionStorage` and are never logged or stored server-side.
- **Firebase Auth & Firestore:** Server-side verification via `firebase-admin` using `FIREBASE_SERVICE_ACCOUNT_JSON` (raw or base64). `.env` and `serviceAccountKey.json` are excluded via `.gitignore`.
- **Upload Guards:** Enforces 4 MB audio/resume caps on serverless deployments (10 MB local), PDF page limits, and DOCX paragraph limits.

---

## Testing & Verification

```bash
# Python & FastAPI suites (292 tests)
pytest tests -q
pytest backend/tests -q

# Frontend typecheck & production build
cd frontend && npm run typecheck && npm run build
```

---

## Roadmap

- [x] **v1.0–v2.5:** Resume Analyzer, GitHub Profile Analyzer, AI Mock Interview, LeetCode Coach
- [x] **v3.0–v3.2.2:** Placement Dashboard, Pipeline Manager, BYOK Gemini, Firebase Auth/Sync, Security Hardening
- [x] **v3.3.0:** Deep Engineering Engines — skill alias graph, JD tiers, contextual verification, compound/hyphen section parser, rate-budgeted GitHub tree/CI/test/README inspector, exact `Link`-header commits, adaptive interview probing, LeetCode GraphQL recency & Python AST analyzer, grounded zero-fabrication telemetry
- [x] **v4.0.0:** Full-Stack Next.js 15 + Stateless FastAPI migration — Monochrome Graphite × Brushed Coral design system, exact SVG brand suite, native `<dialog>` & responsive `@container` tables, skeletal loaders, line-numbered AST editor, split-pane Resume section studio, explicit Gemini capability banners, 1-click labelled Demo Mode for all 5 modules, Settings diagnostics page, and GitHub repo integration

---

## License

MIT — see [LICENSE](LICENSE).

---

*If this saved you time, a [star on GitHub](https://github.com/UdeepChowdary/DevPilot_AI) helps others find it.*
