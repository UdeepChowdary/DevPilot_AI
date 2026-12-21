# DevPilot AI v4.0.0 — Stack Migration Plan & API Contracts

**Branch:** `feat/v4-nextjs-fastapi` (branched from `main` at `37625d8` / `v3.3.0`)  
**Baseline Verification:** `pytest -q` → **278 passed in 67.09s**  
**Local Runtime Environment:** Node `v24.19.0` · npm `11.12.1` · Python `3.13.9`

---

## 1. Phase Tracker

| Phase | Scope | Status | Exit Criteria |
| --- | --- | --- | --- |
| **Phase 0** | Branch, baseline test verification, `utils/` audit, `docs/DESIGN.md`, `docs/v4-migration-plan.md` | **DONE** | Approved |
| **Phase 1** | Stateless FastAPI backend (`backend/`), minimal `utils/` decoupling, lean `backend/requirements.txt`, `requirements-local-ml.txt`, `backend/Dockerfile`, `backend/tests/` | **DONE** | `pytest tests -q` (278 passed) + `pytest backend/tests -q` (14 passed); core lean deps measured at `387.7 MB` |
| **Phase 2** | Next.js App Router scaffold (`frontend/`), Tailwind design tokens, SSR `/` landing page (GSAP), `/auth` (Firebase Web SDK), `/app/layout.tsx` (ERS rail + `⌘K` Command Bar) | **DONE** | `npm run typecheck` + `npm run build` green (`11/11` routes) |
| **Phase 3.1** | Migrate Module 1: **Resume Analyzer** (`/app/resume`) | **DONE** | `npm run typecheck` + `npm run build` green (`/app/resume`: `10.4 kB`) |
| **Phase 3.2** | Migrate Module 2: **GitHub Profile Analyzer** (`/app/github`) | **DONE** | `npm run typecheck` + `npm run build` green (`/app/github`: `6.26 kB`) |
| **Phase 3.3** | Migrate Module 3: **LeetCode Coach** (`/app/leetcode`) | **DONE** | `npm run typecheck` + `npm run build` green (`/app/leetcode`: `5.86 kB`) |
| **Phase 3.4** | Migrate Module 4: **AI Mock Interview** (`/app/interview`) | **DONE** | `npm run typecheck` + `npm run build` green (`/app/interview`: `6.9 kB`) |
| **Phase 3.5** | Migrate Module 5: **Placement Readiness Dashboard** (`/app/dashboard`) | **DONE** | `npm run typecheck` + `npm run build` green (`/app/dashboard`: `11.3 kB`) |
| **Phase 4** | End-to-end verification, `vercel.json`, secret/gitleaks hygiene check, PR readiness | **DONE** | `pytest tests`, `pytest backend/tests`, `typecheck`, `next build`, secret scan clean |

---

## 2. Phase 0 Audit Findings (`utils/` & `pages/`)

### 2.1 Streamlit Coupling Audit (AST-Verified)
13 of 19 files inside `utils/` have **zero `streamlit` imports**:
- **CLEAN (13):** `__init__.py`, `ats_scorer.py`, `bullet_enhancer.py`, `constants.py`, `github_ai_reviewer.py`, `github_scorer.py`, `hf_models.py`, `interview_coach.py`, `keyword_extractor.py`, `leetcode_coach.py`, `pdf_generator.py`, `placement_tracker.py`, `resume_parser.py`.
- **COUPLED (6 — exact plan for Phase 1):**
  1. `utils/firebase_client.py` (3 lines: `st.secrets` lookup inside `get_config_val`) — **Keep safe `try/except`** so FastAPI works purely from env vars, and **add `FIREBASE_SERVICE_ACCOUNT_JSON` (raw JSON or base64)** support inside **both** `is_firestore_configured()` and `get_firestore_client()` while preserving `FIREBASE_SERVICE_ACCOUNT_PATH` and `FIREBASE_CLIENT_EMAIL`/`FIREBASE_PRIVATE_KEY`. Also ensure `backend/deps.py` initializes `firebase_admin` via `firebase_client` before calling `auth.verify_id_token`.
  2. `utils/firebase_db.py` (`save_module_data`, `load_module_data`, `load_all_user_data` are pure and take explicit `uid: str`; only `hydrate_session_from_cloud`/`sync_*` use `st.session_state`) — **Leave module-level `from utils.firebase_auth import get_current_user` intact** because `tests/test_firebase_db.py` (lines 128, 140, 172) patches `utils.firebase_db.get_current_user`, and `firebase_auth.py` only imports `streamlit` lazily inside functions.
  3. `utils/gemini_client.py` (`ask`, `ask_json` accept explicit `api_key`; `render_byok_section` is Streamlit UI) — **Keep `ask`/`ask_json` untouched**; add a clean public helper `transcribe_audio(audio_bytes: bytes, mime_type: str, api_key: str) -> str` (with API-key redaction matching `ask()` lines 239–243 and explicit handling for `audio/webm;codecs=opus`) so FastAPI and `pages/3_Mock_Interview.py` stop reaching into private `_get_client` and stop hardcoding `audio/wav`.
  4. `utils/github_fetcher.py` (4 lines: optional `st.session_state`/`st.secrets` fallback in `_get_headers`) — **Already guarded with `try/except`**, FastAPI passes `token` explicitly. No breaking change needed.
  5. `utils/firebase_auth.py` — Streamlit-only session/UI helper; **unused by FastAPI** (FastAPI verifies Firebase ID tokens via `firebase_admin.auth.verify_id_token` inside `backend/deps.py`).
  6. `utils/sidebar.py` — Streamlit-only UI renderer; **unused by FastAPI**.

### 2.2 Serverless / Vercel Compatibility Findings
- **Heavy ML (`torch`, `transformers`):** Only imported lazily inside `utils/hf_models.py` and `utils/bullet_enhancer.py` (`_get_t5_pipeline`). Moving both to `requirements-local-ml.txt` keeps production `backend/requirements.txt` free of PyTorch (~2 GB saved).
  - Note: FastAPI will map `"hf"`/`"offline"` engine requests gracefully to the deterministic AST/expectation-matched/rule-based fallbacks already built into `utils/hf_models.py`, `utils/github_ai_reviewer.py`, `utils/interview_coach.py`, `utils/leetcode_coach.py`, and `utils/placement_tracker.py`.
- **`nltk.download()` at Import Time:** Both `utils/ats_scorer.py` (lines 12–14) and `utils/keyword_extractor.py` (lines 10–12) call `nltk.download("stopwords"|"punkt"|"punkt_tab", quiet=True)` at module import time. In Phase 1, ensure `NLTK_DATA` defaults to `/tmp/nltk_data` if the filesystem is read-only and wrap downloads so offline/serverless cold starts never crash.
- **Bundle Size Watchlist (`backend/requirements.txt`):** `spacy` + `en_core_web_sm-3.8.0` + `scikit-learn` + `PyMuPDF` (`fitz`) + `nltk` + `firebase-admin` + `google-genai` + `fpdf2` + `python-docx`. Phase 1 will verify installed footprint against Vercel's 500 MB unzipped Python serverless limit; if `spacy` + `en_core_web_sm` pushes close, we already have `SPACY_AVAILABLE` graceful fallback in `utils/keyword_extractor.py`, plus `backend/Dockerfile` as a Render/Railway escape hatch.
- **Audio MIME Handling:** `pages/3_Mock_Interview.py` currently hardcodes `mime_type="audio/wav"`. The v4.0.0 endpoint accepts `audio/webm`, `audio/webm;codecs=opus`, `audio/wav`, `audio/mpeg`, `audio/mp4` and enforces a `4 MB` max upload guard to stay under Vercel's `4.5 MB` request body cap.
- **Untrusted Resume Upload Guard:** Reuse `MAX_RESUME_SIZE` (10 MB; note Vercel body limit of 4.5 MB — expose exact limit error message clearly in API and frontend dropzone so Vercel deployments reject `> 4 MB` cleanly before hitting platform 413).

### 2.3 Environment & Secret Hygiene
- Existing `.gitignore` already blocks `.env`, `.env.local`, `.streamlit/secrets.toml`, `*serviceAccount*.json`, `*service-account*.json`, `firebase-credentials.json`, `.devpilot_session*`, `.worktrees/`, `.superpowers/`.
- Phase 1/2 will add `frontend/node_modules/`, `frontend/.next/`, `backend/__pycache__/`, and `backend/.env` if needed.
- **Backend env vars:** `FIREBASE_SERVICE_ACCOUNT_JSON` (raw or base64 JSON), `FIREBASE_PROJECT_ID`, `ALLOWED_ORIGINS`, optional `GITHUB_TOKEN`, optional `GEMINI_API_KEY` (never required when BYOK header is used).
- **Frontend env vars (`NEXT_PUBLIC_*` — public web config ONLY):** `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`.

---

## 3. Shared Auth & Header Conventions

| Header | Required | Purpose |
| --- | --- | --- |
| `Authorization: Bearer <firebase_id_token>` | Optional on stateless analysis routes; **Required** on `/api/v1/dashboard/sync/*` & `/api/v1/user/*` | Verified server-side via `firebase_admin.auth.verify_id_token` in `backend/deps.py` |
| `X-Gemini-Api-Key: <key>` | Optional | Per-request BYOK Gemini key; never logged, cached, or written to disk/env |
| `X-GitHub-Token: <pat>` | Optional | Per-request GitHub PAT to unlock 5,000 req/hr for GitHub deep inspection |

---

## 4. Exact FastAPI Endpoint Contracts (`/api/v1/*`)

OpenAPI docs served at `/api/docs`. All JSON responses use Pydantic v2 models under `backend/schemas/`.

### System & Auth
| Method | Path | Auth | Backing Function | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | — | Returns `{ status, version: "4.0.0", ml_mode: "lean" \| "local-ml", firebase_configured }` |
| `GET` | `/api/v1/user/state` | Bearer | `firebase_db.load_all_user_data(uid)` | Hydrates all 5 saved modules for signed-in user |
| `PUT` | `/api/v1/user/state/{module}` | Bearer | `firebase_db.save_module_data(uid, module, data)` | Validates `module` in `{resume, github, interview, leetcode, placement}` |

### Module 1 — Resume Analyzer (`/api/v1/resume/*`)
| Method | Path | Input | Backing `utils/` Calls | Output |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/resume/analyze` | `multipart/form-data`: `file` (PDF/DOCX/TXT), optional `jd_text`, `enhancement_mode` (`rule_based` \| `gemini` \| `t5`), optional `max_bullets` | `resume_parser.extract_text_from_{pdf,docx,txt}`, `detect_sections`, `extract_bullet_points`, `keyword_extractor.extract_keywords`, `compare_keywords`, `ats_scorer.score_resume`, `bullet_enhancer.enhance_bullets` | `{ filename, resume_text, word_count, sections, ats, keywords, enhanced_bullets, engine_used }` |
| `POST` | `/api/v1/resume/enhance-bullets` | JSON `{ bullets: string[], mode, max_bullets }` | `bullet_enhancer.enhance_bullets` | `{ bullets: EnhancedBullet[] }` |
| `POST` | `/api/v1/resume/export/pdf` | JSON resume results payload | `pdf_generator.generate_resume_pdf` | `application/pdf` binary stream |

### Module 2 — GitHub Profile Analyzer (`/api/v1/github/*`)
| Method | Path | Input | Backing `utils/` Calls | Output |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/github/analyze` | JSON `{ username, max_deep_repos?: 5 }` + optional `X-GitHub-Token` | `github_fetcher.validate_github_username`, `fetch_complete_github_data`, `github_scorer.audit_github_profile`, `generate_markdown_report` | `{ data, audit, markdown_report }` |
| `POST` | `/api/v1/github/critique` | JSON `{ profile_data, audit_data, engine: "hf" \| "gemini" }` | `github_ai_reviewer.generate_ai_critique` | Grounded critique JSON (per-repo language + deep signals) |
| `POST` | `/api/v1/github/export/pdf` | JSON `{ gh_data, audit }` | `pdf_generator.generate_github_pdf` | `application/pdf` binary stream |

### Module 3 — AI Mock Interview (`/api/v1/interview/*`)
| Method | Path | Input | Backing `utils/` Calls | Output |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/interview/questions` | JSON `{ role, company_style, category_focus, resume_context, num_questions, engine }` | `interview_coach.generate_interview_questions` | `{ questions: Question[] }` |
| `POST` | `/api/v1/interview/transcribe` | `multipart/form-data`: `audio` (`audio/webm;codecs=opus` etc., max 4 MB) + `X-Gemini-Api-Key` | `gemini_client.transcribe_audio` (new helper wrapping `google.genai`) | `{ transcript: string }` (400 if no BYOK key) |
| `POST` | `/api/v1/interview/evaluate` | JSON `{ question_obj, candidate_answer, role, company_style, engine }` | `interview_coach.evaluate_candidate_answer`, `generate_follow_up_question` | `{ evaluation, follow_up }` |
| `POST` | `/api/v1/interview/summarize` | JSON `{ evaluations, role, company_style }` | `interview_coach.summarize_interview_session` | Session scorecard JSON |
| `POST` | `/api/v1/interview/export/pdf` | JSON `{ session }` | `pdf_generator.generate_interview_pdf` | `application/pdf` binary stream |

### Module 4 — LeetCode Coach (`/api/v1/leetcode/*`)
| Method | Path | Input | Backing `utils/` Calls | Output |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/leetcode/analyze` | JSON `{ username, track?: "FAANG / Big Tech 75" }` | `leetcode_coach.validate_leetcode_username`, `fetch_leetcode_stats`, `audit_algorithmic_readiness`, `generate_practice_roadmap` | `{ stats, audit, roadmap }` |
| `POST` | `/api/v1/leetcode/manual` | JSON `{ easy, medium, hard, track? }` | `leetcode_coach.audit_algorithmic_readiness`, `generate_practice_roadmap` (explicitly sets `ranking: 0`, `is_self_reported: true`) | `{ stats, audit, roadmap }` |
| `POST` | `/api/v1/leetcode/complexity` | JSON `{ code_snippet, engine: "offline" \| "hf" \| "gemini" }` | `leetcode_coach.analyze_code_complexity` | Complexity, AST anti-patterns & recommendations |
| `POST` | `/api/v1/leetcode/export/pdf` | JSON `{ stats, audit, roadmap }` | `pdf_generator.generate_leetcode_pdf` | `application/pdf` binary stream |

### Module 5 — Placement Readiness Dashboard (`/api/v1/dashboard/*`)
| Method | Path | Input | Backing `utils/` Calls | Output |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/dashboard/defaults` | Public | `DEFAULT_MILESTONES`, `COMPANY_TIERS`, `PIPELINE_STAGES`, `STAGE_COLORS`, `get_sample_pipeline` (only called explicitly when user requests sample) | Constants & metadata |
| `POST` | `/api/v1/dashboard/readiness` | JSON `{ resume_score?, github_score?, interview_score?, leetcode_score?, custom_weights?, target_tier }` | `placement_tracker.calculate_placement_readiness` | ERS composite, 4 pillars, strengths, bottlenecks, actions |
| `POST` | `/api/v1/dashboard/strategy` | JSON `{ placement_data, engine: "hf" \| "gemini" }` | `placement_tracker.generate_placement_strategy` | Dynamic 4-week sprint & executive verdict |
| `POST` | `/api/v1/dashboard/milestones/progress` | JSON `{ milestones }` | `placement_tracker.calculate_milestone_progress` | Progress & category breakdown |
| `POST` | `/api/v1/dashboard/pipeline/analytics` | JSON `{ applications }` | `placement_tracker.calculate_pipeline_analytics` | Funnel metrics & stage counts |
| `POST` | `/api/v1/dashboard/pipeline/import-json` | JSON `{ raw_json }` | `placement_tracker.import_pipeline_json` | Validated applications list |
| `POST` | `/api/v1/dashboard/pipeline/export-csv` | JSON `{ applications }` | `placement_tracker.export_pipeline_csv` | `text/csv` stream |
| `POST` | `/api/v1/dashboard/export/pdf` | JSON `{ candidate_name, readiness, milestones_progress, pipeline_analytics, applications }` | `pdf_generator.generate_placement_dossier_pdf` | `application/pdf` binary stream |

*(Note: When authenticated, CRUD changes to milestones/pipeline sync through `PUT /api/v1/user/state/placement` so Firestore stays consistent with `users/{uid}/modules/placement` from v3.3.0.)*

---

## 5. v3.3.0 → v4.0.0 Feature Parity Checklist

- [x] **Resume Analyzer:** PDF/DOCX/TXT upload, compound/dash section detection, JD tier parsing, skill alias graph, proven-vs-claimed evidence table, per-bullet audit, rule/Gemini rewriting (no fake metrics), PDF export.
- [x] **GitHub Analyzer:** Profile fetch + optional PAT, rate-budgeted deep inspection (tests, CI, Docker/manifest, README score, exact default-branch commit counts via `Link` header), repo search/sort, grounded AI critique, Markdown & PDF export.
- [x] **AI Mock Interview:** Role/style/focus/2–5 questions, resume context preload or direct upload, `webm/opus` audio recording & live frequency meter, Gemini audio transcription, expectation-matched 4-dimension grading, adaptive follow-up probe, session summary & PDF export.
- [x] **LeetCode Coach:** Live GraphQL fetch (contest + 30d ACs), honest unranked manual mode, 8-pillar ECharts radar, sub-pattern diagnostics, adaptive roadmap, Python AST complexity & anti-pattern lab, PDF export.
- [x] **Placement Dashboard:** 4-pillar ERS ring & radar, tier benchmarks, calibration presets (opt-in), dynamic 4-week sprint strategy, milestones checklist + custom add, empty-by-default pipeline + opt-in sample load + Kanban/Table toggle + JSON/CSV import/export, Executive Dossier PDF export.
- [x] **Cross-Cutting:** Firebase Web Auth + Firestore sync + Offline Guest Mode, BYOK Gemini key stored only in browser storage (`X-Gemini-Api-Key`), `⌘K` Command Bar, top navigation with live ERS indicator, SSR `/` landing page with GSAP scroll choreography, zero Streamlit regressions (`app.py`, `pages/*.py`, 278 pytest tests intact).

## 6. Deployment Notes

- **Frontend (Vercel):** Set Root Directory to `frontend/`, attach `NEXT_PUBLIC_API_BASE_URL` and public `NEXT_PUBLIC_FIREBASE_*` variables. Uses `frontend/vercel.json`.
- **Backend Option A (Vercel Python):** Deploy repo root or `backend/` with `backend/vercel.json` + `backend/requirements.txt` (lean core deps measured at `387.7 MB`, no `torch`/`transformers`). Note: `backend/api/index.py` requires `utils/` on `PYTHONPATH` — when deploying as a standalone Vercel project, configure Root Directory as repo root with `utils/` included, OR deploy via **Backend Option B**.
- **Backend Option B (Docker on Render / Railway / Fly.io):** Recommended escape hatch if Linux wheel sizes approach 500 MB: `docker build -f backend/Dockerfile -t devpilot-api .` (pre-downloads NLTK data at build time).
- **UI/UX Note:** Initial editorial light palette is shipped and verified; a follow-up visual palette/pattern overhaul is deferred to a dedicated design pass.
