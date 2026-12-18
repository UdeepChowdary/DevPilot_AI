# DevPilot AI — Deep Engineering Analysis Engines Upgrade (v4.0)

**Date:** 2026-12-18
**Status:** Draft for Review
**Scope:** Core analysis engines & module workflows (Resume Analyzer, GitHub Profile Analyzer, AI Mock Interviewer, LeetCode Coach). UI redesign and Next.js/Vercel stack migration are explicitly deferred to a subsequent phase.

---

## 1. Intent & Why

DevPilot AI currently combines a polished Streamlit shell with fast heuristics, but several scoring paths behave like surface-level checklists (counting action verbs globally, awarding GitHub points for bio/location/avatar, grading mock interview answers by generic backend buzzwords, and evaluating LeetCode code complexity with naive string matching).

The goal of this upgrade is to replace checklist/buzzword heuristics with **evidence-based, in-depth engineering diagnostics** across all four core modules while keeping `utils/` pure Python (decoupled from `st.session_state`) so the engines can later be wrapped directly in FastAPI endpoints for a Next.js + Vercel deployment.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Resume Analyzer:** Deliver section-weighted JD alignment, skill alias normalization, proven-vs-claimed skill verification, required-vs-preferred JD gap classification, and a per-bullet quality audit.
- **GitHub Profile Analyzer:** Inspect real repository engineering artifacts (file tree for tests/CI/containers/manifests, README structural depth, commit history & cadence) and replace metadata-heavy checklist scoring with engineering-depth signals.
- **AI Mock Interviewer:** Fix all 4 existing bugs (role/focus ignored in `hf` mode, `c++`/`c#` regex bug, `text_area` key sync on audio transcription, static Redis `ideal_answer`), add question-expectation-matched grading, and support adaptive follow-up probing.
- **LeetCode Coach:** Enrich GraphQL ingestion with contest history and recent submissions, stop multi-tag pillar distortion, diagnose sub-pattern blind spots, and replace regex code complexity checks with real Python `ast` structural analysis.
- **Future Portability:** Keep all new analysis functions in `utils/` framework-agnostic (pure Python inputs/outputs, no `streamlit` imports required for core logic).
- **Backward Compatibility:** Preserve all existing top-level return keys expected by `pages/5_Placement_Dashboard.py`, `utils/pdf_generator.py`, `utils/firebase_db.py`, and existing `tests/`.

### Non-Goals
- Redesigning the Streamlit visual theme or migrating the frontend to Next.js/React/Vercel (deferred to Phase 2).
- Adding heavy multi-GB local neural models (e.g., `sentence-transformers`, `flan-t5-large`, or local `whisper`).
- Requiring a Gemini API key for core functionality.

### Anti-Goals
- Do not break unauthenticated GitHub users by exhausting the 60 req/hr rate limit on every profile scan (must budget & cache API calls).
- Do not introduce `st.session_state` dependencies inside `utils/` scoring/parsing modules.
- Do not allow unescaped external text (GitHub READMEs, commit messages, LeetCode titles, resume snippets) into HTML templates.

---

## 3. Constraints

1. **100% Offline-Capable Core:** Every new diagnostic must run deterministically offline without an API key; Gemini 2.0 Flash remains an optional enhancement layer.
2. **CPU & Bundle Discipline:** Rely on Python standard library (`ast`, `re`, `math`), existing `scikit-learn` / `nltk` / `spacy` / `PyMuPDF`, and clean HTTP calls—no heavy new ML dependencies so future Vercel Python Functions stay lean.
3. **API Rate-Limit Safety (GitHub):** Deep repo inspection is capped to top `N=5` original non-empty repos, checks `X-RateLimit-Remaining` before deep calls, and falls back gracefully to shallow metadata if rate-limited.
4. **Pure-Python Boundary:** New `utils/` functions accept plain Python data structures and optional `token`/`api_key` args rather than reading `st.session_state` directly (keeping existing fallback wrappers only where legacy callers omit args).

---

## 4. Approaches Considered

1. **Approach 1 — Deep Structural & Evidence-Based Engines + Optional Gemini Synthesis (Chosen):**
   Upgrade the Python engines to inspect real structural evidence (resume sections & bullet anatomy, GitHub trees/READMEs/commits, interview `key_expectations` & adaptive follow-ups, LeetCode sub-patterns & Python `ast` traversal), while keeping Gemini as an optional synthesis layer. Fast, CPU-friendly, 100% offline-capable, and directly portable to FastAPI/Vercel later.
2. **Approach 2 — Heavy Local ML (`sentence-transformers` + `flan-t5-large` + `faster-whisper`):**
   Adds true dense embeddings and offline STT, but introduces multi-GB model downloads, slow CPU inference (10–30s per action), and serverless bundle bloat.
3. **Approach 3 — Gemini-First Pipeline with Minimal Offline Fallback:**
   Produces rich prose quickly, but degrades badly when users lack an API key and undermines offline parity.

**Decision:** Approach 1 was selected.

---

## 5. Module-by-Module Technical Design

### 5.1 Resume Analyzer (`utils/keyword_extractor.py`, `utils/ats_scorer.py`, `utils/bullet_enhancer.py`, `pages/1_Resume_Analyzer.py`)

#### Problems Today
- `compare_keywords` treats `k8s` vs `kubernetes` and `postgres` vs `postgresql` as unrelated misses.
- `ats_scorer` scores global `len(tokens & ACTION_VERBS)` and global quantification counts without checking *which* bullets are weak or *where* skills appear.
- JD matching is flat TF-IDF with no distinction between **Required** vs **Preferred/Nice-to-Have** requirements.

#### Upgrades
1. **Canonical Skill Alias Graph (`utils/keyword_extractor.py`):**
   - Add `SKILL_ALIASES: Dict[str, str]` mapping variants to canonical names (e.g., `k8s -> kubernetes`, `postgres -> postgresql`, `js -> javascript`, `ts -> typescript`, `py -> python`, `react.js / reactjs -> react`, `node / nodejs -> node.js`, `golang -> go`, `aws / amazon web services -> aws`, `gcp / google cloud -> gcp`, `ci/cd / github actions / gitlab ci -> ci/cd`, `rest / restful api -> rest api`, `ml -> machine learning`, `dl -> deep learning`).
   - Normalize extracted skills before comparing resume vs. JD so equivalent skills match accurately.
2. **JD Requirement Tier Parser (`extract_jd_requirements(jd_text)` in `utils/keyword_extractor.py`):**
   - Split JD lines/sections using cues (`required`, `must have`, `minimum qualifications`, `basic qualifications` vs. `preferred`, `nice to have`, `bonus`, `plus`).
   - Return `required_skills`, `preferred_skills`, `matched_required`, `missing_required`, `matched_preferred`, `missing_preferred`, and `required_match_rate`.
3. **Proven vs. Claimed Skill Verification (`verify_skill_evidence(sections, skills)` in `utils/ats_scorer.py`):**
   - Compare skills mentioned in `skills` section against skills demonstrated in `experience` + `projects` text.
   - Output:
     - `proven_skills`: skills backed by Experience/Project context.
     - `claimed_only_skills`: skills listed in `Skills` with zero project/experience evidence.
     - `evidence_ratio`: fraction of resume skills backed by real work/project context.
4. **Per-Bullet Anatomy Audit (`audit_resume_bullets(bullets, target_skills)` in `utils/ats_scorer.py`):**
   - Evaluate each extracted bullet across 4 criteria:
     1. **Action:** Starts with strong non-weak action verb (`ACTION_VERBS - WEAK_VERBS`).
     2. **Tech/Domain Context:** References a concrete technical skill or system artifact.
     3. **Scope/Method:** Explains *how* or *what scale* (architecture, pipeline, API, concurrency, users, etc., length >= 8 words).
     4. **Quantified Impact:** Contains a validated metric (`_count_quantifications`).
   - Grade each bullet (`Strong` / `Moderate` / `Weak`), score `0–100`, and emit an exact `fix_hint` (e.g., *"Add a quantified outcome (%, ms, scale)"*, *"Replace weak opener 'Worked on'"*).
5. **Upgraded `score_resume` Calibration (Preserving Helper Contracts):**
   - Keep `_score_sections`, `_score_length`, `_score_formatting`, `_score_keyword_match`, and `_score_impact` backward-compatible for direct callers/tests (`max` values remain `30 / 25 / 20 / 15 / 10`), while upgrading `score_resume(...)` internals:
     - `Keyword & JD Alignment (30 pts)`: blends section-weighted TF-IDF cosine similarity (weighting `experience` + `projects` 1.5x over `skills` list) + canonical required-skill coverage (weighting `required` 2x over `preferred`).
     - `Impact & Bullet Quality (25 pts)`: when bullet points are present, blends per-bullet anatomy quality score + action-verb/quantification metrics + weak-verb penalty (falling back smoothly to existing action/quant logic if no bullet formatting is used).
     - `Section Completeness & Evidence (20 pts)`: `14 pts` for core section presence + `6 pts` for `evidence_ratio` (proven vs. claimed skills in `score_resume`; `_score_sections` helper retains pure 20-pt section contract).
     - `Length & Conciseness (15 pts)` & `Formatting & Contact Info (10 pts)`: preserved.
   - Add `"bullet_audits"`, `"skill_verification"`, and `"jd_tiers"` keys to the returned dict.
6. **UI Surface (`pages/1_Resume_Analyzer.py`):**
   - Display **Required vs. Preferred JD Gaps**, **Proven vs. Claimed Skills** badges, and a **Bullet-by-Bullet Audit** panel showing why each bullet scored `Strong`/`Moderate`/`Weak` alongside the enhanced rewrite.

---

### 5.2 GitHub Profile Analyzer (`utils/github_fetcher.py`, `utils/github_scorer.py`, `utils/github_ai_reviewer.py`, `pages/2_GitHub_Analyzer.py`)

#### Problems Today
- `score_profile_completeness` (15 pts) acts like a profile checklist (bio, name, avatar, blog, location, company).
- `score_repo_quality` checks only `description`, `license`, `homepage`, and `topics`—it never inspects repo contents, tests, CI, README structure, or commit history.
- A single-commit tutorial upload with a description and MIT license can score near-perfect on repo hygiene.

#### Upgrades
1. **Budgeted Deep Repo Inspection (`inspect_repo_engineering` in `utils/github_fetcher.py`):**
   - Select up to `max_deep_repos = 5` top non-fork, non-empty original repos (ranked by stars + recent push).
   - Check remaining rate limit (`X-RateLimit-Remaining`); if `< 15` (e.g., low unauthenticated quota), cap deep inspection to 2 repos or skip gracefully with a clear `deep_inspection_status` flag.
   - For each inspected repo, fetch:
     - **File Tree (`/repos/{owner}/{repo}/git/trees/{default_branch}?recursive=1`, truncated check or root `/contents` fallback):** detect:
       - `has_tests` (`test`, `tests`, `__tests__`, `spec`, `pytest`, `jest`, `vitest`, `*_test.*`, `test_*.*`)
       - `has_ci` (`.github/workflows/`, `.gitlab-ci.yml`, `Jenkinsfile`, `.circleci/`)
       - `has_container_or_deploy` (`Dockerfile`, `docker-compose.yml`, `vercel.json`, `render.yaml`, `Procfile`, `fly.toml`)
       - `has_dependency_manifest` (`package.json`, `pyproject.toml`, `requirements.txt`, `go.mod`, `Cargo.toml`, `pom.xml`)
       - `has_lint_or_typing` (`tsconfig.json`, `mypy.ini`, `.eslintrc*`, `ruff.toml`, `.prettierrc*`)
       - `source_file_count` (to detect empty/trivial repos)
     - **README Structural Audit (`get_repo_readme_preview(..., max_length=6000)`):**
       - Score README depth (`0–100`): word count, headings count, setup/installation instructions, usage/code blocks, architecture/design explanation, and screenshots/demo links.
     - **Commit History & Cadence (`/repos/{owner}/{repo}/commits?per_page=30`):**
       - Compute `commit_count_sampled`, `active_days_span` (first to latest sampled commit in days), `unique_commit_days`, and `meaningful_commit_ratio` (filtering out low-signal messages like `"update"`, `"fix"`, `"wip"`, `"initial commit"`, `"test"`, `"asdf"`, single-word commits).
       - Flag `is_single_commit_dump` (`commit_count_sampled <= 2` and `source_file_count >= 5`).
2. **Rebalanced Engineering-First Scoring (`utils/github_scorer.py`):**
   - Preserve the exact 5 `dimensions` keys and max bounds (`profile_completeness: 15`, `repo_quality: 35`, `activity_consistency: 25`, `language_diversity: 15`, `community_impact: 10`) so `Placement Dashboard`, `pdf_generator`, and existing unit tests stay 100% compatible, while shifting internal scoring from superficial metadata to deep engineering evidence:
     - `Profile Completeness (15 pts)`: preserved (`score_profile_completeness` contract intact).
     - `Repo Quality & Engineering Depth (35 pts)`: when `deep_repo_inspections` are present, splits into metadata hygiene (`12 pts`: original ratio, description, license, topics, live demo) + **deep engineering depth (`23 pts`: tests present, CI/CD pipelines, container/manifest setup, README architectural depth)**—so shallow metadata alone can no longer earn 35/35. Falls back gracefully to metadata-only scoring when deep inspection is unavailable/skipped.
     - `Activity & Commit Quality (25 pts)`: blends push recency (`10 pts`), active repo breadth (`6 pts`), account maturity (`3 pts`), and **iterative commit cadence + meaningful commit message hygiene (`6 pts`)**, penalizing single-commit tutorial dumps.
   - Enrich each entry in `repo_audits` with `deep_inspected`, `engineering_signals` (`has_tests`, `has_ci`, `has_docker`, `has_manifest`, `readme_score`, `readme_sections`, `commit_count`, `active_span_days`, `meaningful_commit_ratio`, `is_single_commit_dump`), and concrete engineering suggestions (e.g., *"Add automated tests (`tests/`)"*, *"Add GitHub Actions CI workflow"*, *"Expand README with setup & architecture"*).
3. **UI Surface (`pages/2_GitHub_Analyzer.py`):**
   - Add an **Engineering Depth Matrix** in the Repo Health tab showing Tests / CI / Docker / README Depth / Commit Cadence per top repo, plus flag single-commit dumps vs. iteratively engineered projects.

---

### 5.3 AI Mock Interviewer (`utils/interview_coach.py`, `utils/hf_models.py`, `pages/3_Mock_Interview.py`)

#### Bugs Fixed Immediately
1. **`_extract_tech_keywords_from_context` regex bug:** Escape special tech tokens (`c++`, `c#`, `next.js`, `.net`) using boundary-safe matching identical to `keyword_extractor._SKILL_PATTERNS` instead of `rf"{l}"`.
2. **`hf_generate_interview_questions` ignoring `role`, `category_focus`, and `num_questions=5`:** Expand the role-aware taxonomy (Backend, Frontend, Full-Stack, ML/AI, DevOps/Cloud, General SDE) and pass `category_focus` through so `"hf"` and `"offline"` modes respect role, focus (`Mixed`, `Technical/System Design`, `Behavioral`), and `num_questions` (up to 6+).
3. **Audio transcription UI sync (`pages/3_Mock_Interview.py`):** When audio is transcribed, write directly to `st.session_state[ans_key]` before `st.rerun()` so the `st.text_area` displays the transcription immediately; if audio is recorded without a Gemini key, block submission of a literal `"[Audio response recorded...]"` placeholder and clearly inform the user to type their answer or enter a Gemini key (never score a placeholder string as a 15/100 interview attempt).
4. **Hardcoded Redis `ideal_answer`:** Every question in the bank carries its own tailored `ideal_answer` and `expected_concepts` list.

#### Deep Analysis & Adaptive Follow-Up Upgrades
1. **Question-Specific Concept & Rubric Grading (`_evaluate_against_expectations`):**
   - Every question object includes `expected_concepts` (structured concept groups with synonyms/terms mapped to each `key_expectations` bullet) and `question_type` (`"behavioral"` vs. `"technical"`).
   - **Technical Depth (0–25):** Scored by **coverage of this specific question's `expected_concepts`**, not a global list of Redis/Kafka words (so Frontend, ML, DevOps, and Behavioral answers are graded fairly on their own domain).
   - **Structure / STAR (0–25):**
     - For `behavioral`: explicitly detects all 4 STAR components (*Situation*, *Task*, *Action*, *Result*) and reports which STAR element(s) are missing.
     - For `technical`: checks problem framing -> architecture/design -> failure modes/edge cases -> verification/testing.
   - **Tradeoffs & Metrics (0–25):** Checks concrete scale/metrics + explicit trade-offs or failure modes relevant to the prompt.
   - **Communication (0–25):** Uses `analyze_communication_delivery` (filler ratio, pacing, word count).
   - Return `matched_expectations` and `missing_expectations` per evaluation so feedback cites *exactly* what the candidate covered vs. missed.
2. **Adaptive Follow-Up Probing (`generate_follow_up_question`):**
   - After evaluating an answer, if `overall_score < 85` or `missing_expectations` is non-empty, generate a targeted follow-up question probing the highest-priority gap (via Gemini when keyed, or deterministic template tied to the missed expectation/STAR element offline).
   - In `pages/3_Mock_Interview.py`, show a **"Answer Follow-Up Probe"** flow right inside the feedback panel so candidates can refine their response and see their score/feedback update.

---

### 5.4 LeetCode Coach (`utils/leetcode_coach.py`, `utils/hf_models.py`, `pages/4_LeetCode_Coach.py`)

#### Problems Today
- `fetch_leetcode_stats` only fetches aggregate `acSubmissionNum` and `tagProblemCounts`, ignoring contest rating and recent accepted submissions.
- `TAG_TO_PILLAR_MAP` sums every tag on a problem directly into `pillar_counts`, inflating counts when problems carry multiple tags in the same pillar (e.g., `array` + `string` + `hash table`).
- `ROADMAP_TRACKS` are small static lists (6–14 problems) sorted only by raw pillar count.
- Offline code complexity analysis uses substring checks (`"for" in line`), which misclassifies nested comprehensions, recursion/memoization, sorting inside loops, and hidden `O(N^2)` lookups (`x in list`).

#### Upgrades
1. **Richer GraphQL Ingestion (`fetch_leetcode_stats`):**
   - Extend the GraphQL query (with safe optional handling if fields are null/private) to pull:
     - `userContestRanking`: `rating`, `attendedContestsCount`, `topPercentage`, `globalRanking`.
     - `recentAcSubmissionList(limit: 20)`: `title`, `titleSlug`, `timestamp`, `lang`.
   - Compute **recency/consistency signals** (`submissions_last_7d`, `submissions_last_30d`, `primary_lang_used`, `recent_titles`).
2. **De-Inflated Pillar Scoring & Sub-Pattern Blind Spots (`audit_algorithmic_readiness`):**
   - Track raw tag counts *and* normalize pillar scores against realistic multi-tag overlap (using top tags / dampened aggregation within a pillar rather than unbounded linear sums).
   - Add **Sub-Pattern Diagnostics (`sub_pattern_coverage`)** inside key pillars using the fetched `raw_tag_counts`:
     - *Graphs*: Traversal (`bfs`/`dfs`) vs. `topological sort` vs. `union-find` vs. `shortest path`.
     - *DP*: `dynamic programming` vs. `memoization` vs. `recursion`.
     - *Trees & Strings*: `trie`, `monotonic stack`, `sliding window`, `bit manipulation`, `intervals` / `backtracking`.
   - Incorporate contest rating & recent consistency into `global_standing` (10 pts) when contest data is present, while keeping manual-input compatibility.
3. **Adaptive Sub-Pattern Practice Plan (`generate_practice_roadmap`):**
   - Expand `ROADMAP_TRACKS` and attach `sub_pattern` and `priority_reason` to each problem.
   - Deduplicate against `recent_titles` (don't recommend problems the user just solved!) and rank recommendations by **weakest pillar + missing sub-pattern + appropriate difficulty progression** (Easy -> Medium -> Hard based on current Medium/Hard ratio).
4. **Real Python `ast` Complexity & Anti-Pattern Engine (`analyze_code_complexity` & `hf_analyze_code_complexity`):**
   - When input parses as Python (`ast.parse`), build a dedicated AST visitor (`_PythonComplexityVisitor`) that measures:
     - **True loop nesting depth** (nested `For`/`While`/comprehensions -> `O(N)`, `O(N^2)`, `O(N^3)`).
     - **Sorting detection:** `sort()`/`sorted()` at depth 0 (`O(N log N)`) vs. inside a loop (`O(N^2 log N)`).
     - **Heap operations:** `heapq.heappush`/`heappop` inside a loop (`O(N log K)` / `O(N log N)`).
     - **Binary search detection:** `while l <= r` / `bisect` halving patterns (`O(log N)` or `O(N log N)` if outer loop).
     - **Recursion & Memoization:** self-recursive calls (`func` calling `func`), branching factor (single recursive call vs. 2+ recursive calls like naive Fibonacci/subsets), and whether `@lru_cache` / `@cache` / memo dictionary is present (`O(2^N)` unmemoized exponential warning vs. memoized polynomial).
     - **Hidden Quadratic Anti-Patterns:** membership test `in` on a list/variable inside a loop, `list.pop(0)` / `list.insert(0, ...)` inside a loop, string `+=` concatenation in a loop.
     - **Accurate Space Complexity:** `O(1)` vs `O(H)` recursion stack vs `O(N)`/`O(N^2)` auxiliary containers (`dict`, `set`, `deque`, 1D/2D DP tables).
   - Keep a clean brace/indent-aware fallback for non-Python code (C++, Java, JS/TS) and indicate `analysis_method` (`"Python AST Static Analyzer"` / `"Google Gemini 2.0 Flash"` / `"Cross-Language Heuristic"`).

---

## 6. Testing & Verification Strategy

- Preserve and run all existing tests (`pytest`) with zero regressions.
- Add targeted unit & integration tests (mocking GitHub REST and LeetCode GraphQL HTTP responses, zero live network dependency in CI):
  - `tests/test_ats_scorer.py` & `tests/test_keyword_extractor.py`: skill aliases (`k8s`/`postgres`), JD required vs. preferred parsing, proven-vs-claimed verification, per-bullet audit grades.
  - `tests/test_github_scorer.py`: deep repo engineering signals (tests/CI/Docker/README depth/single-commit dump detection), rate-limit graceful fallback, XSS escaping of fetched README/commit text.
  - `tests/test_interview_coach.py`: `c++`/`c#` tech extraction, `hf` mode honoring role/focus/num_questions=5, expectation-matched grading across Frontend/Behavioral/Backend, STAR missing-element detection, adaptive follow-up generation.
  - `tests/test_leetcode_coach.py`: extended GraphQL parsing (contest + recent submissions), deduplication of recently solved roadmap items, sub-pattern blind spots, and Python `ast` complexity tests (`O(N^2)` nested loop, `O(N log N)` sort, `O(2^N)` unmemoized recursion vs. `@lru_cache`, `list.pop(0)` anti-pattern).
