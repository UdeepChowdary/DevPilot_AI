# DevPilot AI Deep Engineering Engines Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade all four core DevPilot AI engines (Resume Analyzer, GitHub Profile Analyzer, AI Mock Interviewer, and LeetCode Coach) from surface-level checklists to evidence-based engineering diagnostics while keeping `utils/` pure Python.

**Architecture:** All scoring, parsing, AST inspection, and adaptive probing logic lives in framework-agnostic `utils/` modules with plain Python inputs/outputs, preserving all existing top-level return keys for `Placement Dashboard`, `pdf_generator`, and `firebase_db`. Streamlit `pages/*.py` consume the enriched fields with strict `html.escape` sanitization.

**Tech Stack:** Python 3.10+, `scikit-learn`, `nltk`, `spacy`, `ast` (stdlib), `requests`, `pytest`, `pytest-mock`, `streamlit`, `plotly`, optional `google-genai`.

**Spec:** [2026-12-18-deep-engines-upgrade-design.md](../specs/2026-12-18-deep-engines-upgrade-design.md)

## Global Constraints

- 100% Offline-Capable Core: Every new diagnostic must run deterministically offline without an API key; Gemini 2.0 Flash remains an optional enhancement layer.
- CPU & Bundle Discipline: Rely on Python standard library (`ast`, `re`, `math`), existing `scikit-learn` / `nltk` / `spacy` / `PyMuPDF`, and clean HTTP calls—no heavy new ML dependencies so future Vercel Python Functions stay lean.
- API Rate-Limit Safety (GitHub): Deep repo inspection is capped to top `N=5` original non-empty repos, checks `X-RateLimit-Remaining` before deep calls (`< 15` caps to 2 or skips), and falls back gracefully to shallow metadata if rate-limited.
- Pure-Python Boundary: New `utils/` functions accept plain Python data structures and optional `token`/`api_key` args rather than reading `st.session_state` directly.
- Backward Compatibility: Preserve existing `dimensions` keys/max bounds (`15 / 35 / 25 / 15 / 10` for GitHub, `30 / 25 / 20 / 15 / 10` for ATS) and helper signatures tested by existing unit tests.

## Review Focus

- Empty / malformed resume or JD without explicit Required/Preferred headers must return valid `0–100` scores, fallback `jd_tiers`, and empty `bullet_audits` without `ZeroDivisionError` (covered in Task 1 & Task 2).
- GitHub low rate-limit (`X-RateLimit-Remaining < 15`), empty repo (`409` from `/git/trees`), or truncated tree responses must degrade gracefully to shallow metadata without failing the profile audit (covered in Task 3 & Task 4).
- Untrusted `<script>` / HTML payloads inside GitHub READMEs, commit messages, LeetCode titles, or resume bullets must be escaped via `html.escape` before rendering in `unsafe_allow_html=True` blocks (covered in Task 2, Task 4, Task 8).
- Mock Interview special tech tokens (`C++`, `C#`, `.NET`, `Next.js`), `hf` mode with `num_questions=5` and Frontend/Behavioral focus, and offline audio without a Gemini key must never crash, cap at 4, or score a placeholder string (covered in Task 5 & Task 6).
- Invalid Python syntax, non-Python languages (C++/Java/JS), unmemoized branching recursion, and LeetCode `userContestRanking: null` / `recentAcSubmissionList: null` must never raise exceptions (covered in Task 7 & Task 8).

---

### Task 1: Resume Keyword Alias Graph & JD Requirement Tier Parser

**Files:**
- Modify: `utils/keyword_extractor.py:23-200`
- Test: `tests/test_keyword_extractor.py` (create)

**Interfaces:**
- Produces in `utils/keyword_extractor.py`:
  - `SKILL_ALIASES: dict[str, str]`
  - `normalize_skill(term: str) -> str`
  - `extract_jd_requirements(jd_text: str) -> dict` returning `{"required_skills": list[str], "preferred_skills": list[str], "all_skills": list[str], "has_explicit_tiers": bool}`
  - Updated `compare_keywords(resume_text: str, jd_text: str) -> dict` adding `"jd_tiers": {"matched_required": list[str], "missing_required": list[str], "matched_preferred": list[str], "missing_preferred": list[str], "required_match_rate": float}` while preserving all existing keys.

- [ ] **Step 1: Write the failing tests**

```python
# tests/test_keyword_extractor.py
from utils.keyword_extractor import normalize_skill, extract_jd_requirements, compare_keywords

def test_skill_aliases_normalize_equivalents():
    assert normalize_skill("k8s") == "kubernetes"
    assert normalize_skill("Postgres") == "postgresql"
    assert normalize_skill("React.js") == "react"
    assert normalize_skill("NodeJS") == "node.js"

def test_compare_keywords_matches_via_aliases():
    resume = "Built microservices with Kubernetes, PostgreSQL, React.js, and NodeJS."
    jd = "Looking for an engineer experienced in k8s, postgres, react, and node.js."
    res = compare_keywords(resume, jd)
    assert "kubernetes" in res["matched"]
    assert "postgresql" in res["matched"]
    assert res["missing"] == []

def test_extract_jd_requirements_splits_required_and_preferred():
    jd = (
        "Required Qualifications:\n"
        "- Strong Python and FastAPI experience\n"
        "- PostgreSQL and Docker\n\n"
        "Preferred / Nice to Have:\n"
        "- Experience with Kubernetes and GraphQL\n"
    )
    tiers = extract_jd_requirements(jd)
    assert tiers["has_explicit_tiers"] is True
    assert "python" in tiers["required_skills"]
    assert "fastapi" in tiers["required_skills"]
    assert "kubernetes" in tiers["preferred_skills"]
    assert "graphql" in tiers["preferred_skills"]

def test_extract_jd_requirements_handles_empty_and_unstructured_jd():
    empty_tiers = extract_jd_requirements("")
    assert empty_tiers["required_skills"] == []
    assert empty_tiers["preferred_skills"] == []
    plain_tiers = extract_jd_requirements("Need Python, Docker, and SQL.")
    assert plain_tiers["has_explicit_tiers"] is False
    assert "python" in plain_tiers["required_skills"]
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pytest tests/test_keyword_extractor.py -v`
Expected: FAIL with `ImportError: cannot import name 'normalize_skill'`

- [ ] **Step 3: Implement `SKILL_ALIASES`, `normalize_skill`, `extract_jd_requirements`, and alias-aware `compare_keywords` in `utils/keyword_extractor.py`**

Add `SKILL_ALIASES` (mapping `k8s->kubernetes`, `postgres->postgresql`, `js->javascript`, `ts->typescript`, `py->python`, `react.js`/`reactjs->react`, `vue.js`/`vuejs->vue`, `next`/`nextjs->next.js`, `node`/`nodejs->node.js`, `express.js->express`, `golang->go`, `amazon web services->aws`, `google cloud->gcp`, `restful api->rest`, `ci/cd` aliases, `ml->machine learning`, `dl->deep learning`, `nlp->natural language processing`, `llm`/`large language models->llm`). Update `_tech_skills_in_text` and `compare_keywords` to canonicalize matched terms, parse JD tiers line-by-line by heading cues (`required`/`must have`/`minimum qualifications`/`basic qualifications` vs. `preferred`/`nice to have`/`bonus`/`plus`/`desired`), and populate `jd_tiers` on `compare_keywords`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `pytest tests/test_keyword_extractor.py -v`
Expected: 4 PASSED

- [ ] **Step 5: Commit**

```bash
git add utils/keyword_extractor.py tests/test_keyword_extractor.py
git commit -m "feat(resume): add skill alias graph and JD requirement tier parser"
```

---

### Task 2: Resume Skill Verification, Per-Bullet Audit & Section-Weighted Scoring

**Files:**
- Modify: `utils/ats_scorer.py:97-272`
- Modify: `pages/1_Resume_Analyzer.py:350-650`
- Test: `tests/test_ats_scorer.py`

**Interfaces:**
- Consumes from Task 1: `extract_jd_requirements`, `normalize_skill`, `_tech_skills_in_text` from `utils/keyword_extractor.py`.
- Produces in `utils/ats_scorer.py`:
  - `verify_skill_evidence(sections: dict[str, str], extracted_skills: list[str] | None = None) -> dict` returning `{"proven_skills": list[str], "claimed_only_skills": list[str], "evidence_ratio": float}`
  - `audit_resume_bullets(bullets: list[str], target_skills: list[str] | None = None) -> list[dict]` returning items with `{"bullet": str, "score": int, "grade": str, "has_action_verb": bool, "has_tech": bool, "has_scope": bool, "has_metric": bool, "matched_skills": list[str], "fix_hint": str}`
  - Updated `score_resume(resume_text: str, jd_text: str | None, detected_sections: dict) -> dict` adding `"bullet_audits"`, `"skill_verification"`, and `"jd_tiers"` while keeping `total`, `breakdown`, `strengths`, `weaknesses`, and helper functions `_score_sections`, `_score_length`, `_score_formatting`, `_score_keyword_match`, `_score_impact` backward-compatible.

- [ ] **Step 1: Write the failing tests in `tests/test_ats_scorer.py`**

```python
from utils.ats_scorer import verify_skill_evidence, audit_resume_bullets, score_resume

def test_verify_skill_evidence_separates_proven_and_claimed():
    sections = {
        "skills": "Python, Docker, Kubernetes, Rust",
        "experience": "Engineered FastAPI microservices in Python deployed with Docker.",
        "projects": "Built CLI tool.",
    }
    res = verify_skill_evidence(sections)
    assert "python" in res["proven_skills"]
    assert "docker" in res["proven_skills"]
    assert "kubernetes" in res["claimed_only_skills"]
    assert "rust" in res["claimed_only_skills"]
    assert 0.0 < res["evidence_ratio"] < 1.0

def test_audit_resume_bullets_grades_strong_vs_weak():
    bullets = [
        "Architected Python and Redis caching pipeline serving 50k users, cutting p99 latency by 42%.",
        "Worked on backend tasks.",
    ]
    audits = audit_resume_bullets(bullets, target_skills=["python", "redis"])
    assert len(audits) == 2
    assert audits[0]["grade"] == "Strong"
    assert audits[0]["score"] >= 80
    assert audits[1]["grade"] == "Weak"
    assert audits[1]["fix_hint"]

def test_score_resume_includes_deep_diagnostics_and_handles_empty_bullets():
    res = score_resume("Short plain text resume without bullets.", None, {"skills": "Python"})
    assert 0 <= res["total"] <= 100
    assert "bullet_audits" in res and res["bullet_audits"] == []
    assert "skill_verification" in res
    assert "jd_tiers" in res
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pytest tests/test_ats_scorer.py -v`
Expected: FAIL with `ImportError: cannot import name 'verify_skill_evidence'`

- [ ] **Step 3: Implement `verify_skill_evidence`, `audit_resume_bullets`, and section-weighted `score_resume` in `utils/ats_scorer.py`, and render in `pages/1_Resume_Analyzer.py`**

In `utils/ats_scorer.py`:
- Keep `_score_sections`, `_score_length`, `_score_formatting`, `_score_keyword_match`, and `_score_impact` intact for unit tests.
- Implement `verify_skill_evidence(sections, extracted_skills=None)` normalizing skills via `normalize_skill` and checking `experience` + `projects` + `summary` text.
- Implement `audit_resume_bullets(bullets, target_skills=None)` scoring Action Verb (`25`), Tech Specificity (`25`), Scope (`20`, >= 8 words & engineering nouns), and Quantified Metric (`30`, `_count_quantifications`), grading `Strong` (>=75), `Moderate` (>=45), `Weak` (<45).
- In `score_resume`, compute section-weighted text for TF-IDF (duplicating `experience`/`projects` lines 1.5x–2x relative to `skills` when JD is present) blended with canonical `required_match_rate` (`jd_tiers`), blend per-bullet quality when bullets exist, factor `evidence_ratio` into section/evidence points (`14` section + `6` evidence inside `score_resume`), and attach `"bullet_audits"`, `"skill_verification"`, `"jd_tiers"`.
- In `pages/1_Resume_Analyzer.py`, render Required vs. Preferred JD skill chips, Proven vs. Claimed skill verification panel, and per-bullet audit badges inside the Enhanced Bullets / Keywords tabs with `html.escape`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `pytest tests/test_ats_scorer.py tests/test_keyword_extractor.py tests/test_resume_parser.py -v`
Expected: All PASSED

- [ ] **Step 5: Commit**

```bash
git add utils/ats_scorer.py pages/1_Resume_Analyzer.py tests/test_ats_scorer.py
git commit -m "feat(resume): add skill verification, per-bullet audit, and section-weighted ATS scoring"
```

---

### Task 3: GitHub Budgeted Deep Repository Engineering Inspector

**Files:**
- Modify: `utils/github_fetcher.py:197-303`
- Test: `tests/test_github_scorer.py`

**Interfaces:**
- Produces in `utils/github_fetcher.py`:
  - `analyze_readme_structure(readme_text: str | None) -> dict` returning `{"readme_score": int, "word_count": int, "heading_count": int, "sections": list[str]}`
  - `inspect_repo_engineering(owner: str, repo_name: str, default_branch: str = "main", token: str | None = None) -> dict` returning `{"deep_inspected": bool, "has_tests": bool, "has_ci": bool, "has_container_or_deploy": bool, "has_dependency_manifest": bool, "has_lint_or_typing": bool, "source_file_count": int, "readme_score": int, "readme_sections": list[str], "commit_count_sampled": int, "active_days_span": int, "unique_commit_days": int, "meaningful_commit_ratio": float, "is_single_commit_dump": bool, "sample_commit_messages": list[str]}`
  - Updated `fetch_complete_github_data(..., max_deep_repos: int = 5)` adding `"deep_inspections": dict[str, dict]` and `"deep_inspection_status": str` (`"complete" | "budget_capped" | "skipped_rate_limit"`).

- [ ] **Step 1: Write the failing tests in `tests/test_github_scorer.py`**

```python
from unittest.mock import patch, MagicMock
from utils.github_fetcher import analyze_readme_structure, inspect_repo_engineering, fetch_complete_github_data

def test_analyze_readme_structure_detects_engineering_sections():
    md = "# Project\n## Architecture\nMicroservices diagram.\n## Installation\n```bash\npip install -r requirements.txt\n```\n## Usage\nRun app.\n![demo](https://img.png)\n" + ("word " * 120)
    res = analyze_readme_structure(md)
    assert res["readme_score"] >= 70
    assert "architecture" in res["sections"]
    assert "setup" in res["sections"]
    assert "usage" in res["sections"]

def test_inspect_repo_engineering_detects_tests_ci_and_commit_cadence():
    tree_resp = MagicMock(status_code=200, json=lambda: {
        "truncated": False,
        "tree": [
            {"path": "src/app.py", "type": "blob"},
            {"path": "tests/test_app.py", "type": "blob"},
            {"path": ".github/workflows/ci.yml", "type": "blob"},
            {"path": "Dockerfile", "type": "blob"},
            {"path": "requirements.txt", "type": "blob"},
        ],
    })
    readme_resp = MagicMock(status_code=200, text="# App\n## Installation\npip install\n## Usage\nrun")
    commits_resp = MagicMock(status_code=200, json=lambda: [
        {"commit": {"message": "feat: add async queue worker", "author": {"date": "2026-12-10T10:00:00Z"}}},
        {"commit": {"message": "test: cover edge cases in parser", "author": {"date": "2026-12-01T10:00:00Z"}}},
    ])
    with patch("utils.github_fetcher._session.get", side_effect=[tree_resp, readme_resp, commits_resp]):
        res = inspect_repo_engineering("octocat", "demo-repo", default_branch="main")
    assert res["deep_inspected"] is True
    assert res["has_tests"] is True
    assert res["has_ci"] is True
    assert res["has_container_or_deploy"] is True
    assert res["has_dependency_manifest"] is True
    assert res["active_days_span"] == 9
    assert res["meaningful_commit_ratio"] == 1.0
    assert res["is_single_commit_dump"] is False

def test_inspect_repo_engineering_handles_empty_repo_409():
    empty_resp = MagicMock(status_code=409)
    readme_resp = MagicMock(status_code=404)
    commits_resp = MagicMock(status_code=409)
    with patch("utils.github_fetcher._session.get", side_effect=[empty_resp, readme_resp, commits_resp]):
        res = inspect_repo_engineering("octocat", "empty-repo")
    assert res["deep_inspected"] is False
    assert res["has_tests"] is False

def test_fetch_complete_github_data_respects_low_rate_limit():
    profile = {"login": "octocat", "_rate_limit_remaining": "8"}
    repos = [{"name": "r1", "fork": False, "stargazers_count": 5, "default_branch": "main", "size": 100}]
    with patch("utils.github_fetcher.get_user_profile", return_value=profile), \
         patch("utils.github_fetcher.get_user_repos", return_value=repos), \
         patch("utils.github_fetcher.get_repo_languages", return_value={"Python": 1000}), \
         patch("utils.github_fetcher.inspect_repo_engineering") as mock_deep:
        data = fetch_complete_github_data("octocat")
    mock_deep.assert_not_called()
    assert data["deep_inspection_status"] == "skipped_rate_limit"
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pytest tests/test_github_scorer.py -k "readme_structure or inspect_repo_engineering or low_rate_limit" -v`
Expected: FAIL with `ImportError`

- [ ] **Step 3: Implement `analyze_readme_structure`, `inspect_repo_engineering`, and rate-budgeted `fetch_complete_github_data` in `utils/github_fetcher.py`**

Implement tree inspection via `/repos/{owner}/{repo}/git/trees/{default_branch}?recursive=1` (handling `409` empty repo and falling back to `/contents` if truncated or non-200), README audit with `max_length=6000`, and `/commits?per_page=30` parsing (`meaningful_commit_ratio` penalizing low-signal messages like `"update"`, `"fix"`, `"wip"`, `"initial commit"`, `"asdf"`, or `< 2` words). In `fetch_complete_github_data`, parse `_rate_limit_remaining`: if `< 15` skip deep inspection (`"skipped_rate_limit"`), if `< 30` cap to 2 repos (`"budget_capped"`), else inspect top `max_deep_repos` non-fork non-empty repos (`"complete"`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `pytest tests/test_github_scorer.py -v`
Expected: All PASSED

- [ ] **Step 5: Commit**

```bash
git add utils/github_fetcher.py tests/test_github_scorer.py
git commit -m "feat(github): add rate-budgeted deep repo tree, README, and commit inspector"
```

---

### Task 4: GitHub Engineering-First Scoring & Repo Audit UI

**Files:**
- Modify: `utils/github_scorer.py:91-675`
- Modify: `pages/2_GitHub_Analyzer.py:510-630`
- Test: `tests/test_github_scorer.py`

**Interfaces:**
- Consumes from Task 3: `deep_inspections` dict from `fetch_complete_github_data`.
- Produces in `utils/github_scorer.py`:
  - Updated `score_repo_quality(original_repos, forked_repos, deep_inspections: dict | None = None)` preserving `max=35.0`, shifting 23 pts to engineering depth when `deep_inspections` is non-empty.
  - Updated `score_activity_consistency(original_repos, profile, deep_inspections: dict | None = None)` preserving `max=25.0`, incorporating 6 pts for commit cadence & meaningful commit hygiene.
  - Updated `audit_github_profile(gh_data)` passing `gh_data.get("deep_inspections")` and enriching `repo_audits` items with `"deep_inspected": bool`, `"engineering_signals": dict`, and `"deep_inspection_status": str`.

- [ ] **Step 1: Write the failing tests in `tests/test_github_scorer.py`**

```python
from utils.github_scorer import score_repo_quality, audit_github_profile

def test_deep_engineering_signals_differentiate_real_repo_from_fluff():
    repos = [{
        "name": "real-service", "full_name": "u/real-service", "html_url": "https://github.com/u/real-service",
        "description": "Distributed cache service in Go", "license": {"key": "mit"},
        "homepage": "https://demo.example.com", "topics": ["go", "redis"], "fork": False,
        "stargazers_count": 5, "forks_count": 1, "language": "Go", "pushed_at": "2026-12-15T00:00:00Z",
    }]
    strong_deep = {"real-service": {
        "deep_inspected": True, "has_tests": True, "has_ci": True, "has_container_or_deploy": True,
        "has_dependency_manifest": True, "has_lint_or_typing": True, "source_file_count": 18,
        "readme_score": 85, "commit_count_sampled": 24, "active_days_span": 21,
        "unique_commit_days": 8, "meaningful_commit_ratio": 0.9, "is_single_commit_dump": False,
    }}
    weak_deep = {"real-service": {
        "deep_inspected": True, "has_tests": False, "has_ci": False, "has_container_or_deploy": False,
        "has_dependency_manifest": False, "has_lint_or_typing": False, "source_file_count": 6,
        "readme_score": 15, "commit_count_sampled": 1, "active_days_span": 0,
        "unique_commit_days": 1, "meaningful_commit_ratio": 0.0, "is_single_commit_dump": True,
    }}
    s_strong, _, _, audits_strong = score_repo_quality(repos, [], deep_inspections=strong_deep)
    s_weak, _, _, audits_weak = score_repo_quality(repos, [], deep_inspections=weak_deep)
    assert s_strong > s_weak + 12.0
    assert audits_strong[0]["engineering_signals"]["has_tests"] is True
    assert audits_weak[0]["engineering_signals"]["is_single_commit_dump"] is True
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pytest tests/test_github_scorer.py::test_deep_engineering_signals_differentiate_real_repo_from_fluff -v`
Expected: FAIL with `TypeError: score_repo_quality() got an unexpected keyword argument 'deep_inspections'`

- [ ] **Step 3: Implement engineering-first scoring in `utils/github_scorer.py` and render Engineering Depth Matrix in `pages/2_GitHub_Analyzer.py`**

In `utils/github_scorer.py`:
- Add optional `deep_inspections: Optional[Dict[str, Any]] = None` to `score_repo_quality` and `score_activity_consistency` (preserving `max=35` and `max=25` and keeping existing metadata-only path when `deep_inspections` is empty/None).
- When `deep_inspections` has inspected repos: allocate `12 pts` to metadata hygiene + `23 pts` to engineering depth (tests coverage, CI/CD, container/manifest, README architectural depth) in `score_repo_quality`; allocate `6 pts` in `score_activity_consistency` to multi-day commit cadence & meaningful commit ratio while flagging `is_single_commit_dump` in `red_flags` and per-repo `suggestions`.
- In `pages/2_GitHub_Analyzer.py` Tab 2, display Engineering Depth badges (`Tests`, `CI/CD`, `Docker/Manifest`, `README Score`, `Commit Cadence`, `Single-Commit Dump` alert) for `deep_inspected` repos, escaping all external strings with `html.escape`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `pytest tests/test_github_scorer.py -v`
Expected: All PASSED

- [ ] **Step 5: Commit**

```bash
git add utils/github_scorer.py pages/2_GitHub_Analyzer.py tests/test_github_scorer.py
git commit -m "feat(github): score repositories by engineering depth, tests, CI, and commit hygiene"
```

---

### Task 5: Mock Interview Bug Fixes, Role-Aware Banks & Expectation-Matched Grading

**Files:**
- Modify: `utils/interview_coach.py:27-667`
- Modify: `utils/hf_models.py:237-442`
- Test: `tests/test_interview_coach.py`

**Interfaces:**
- Produces in `utils/interview_coach.py` and `utils/hf_models.py`:
  - Regex-safe `_extract_tech_keywords_from_context(resume_context: str) -> dict[str, str]`
  - Role- & focus-aware `hf_generate_interview_questions(resume_text, target_tier, role, num_questions, category_focus="Mixed Technical & Behavioral")` returning up to `num_questions` questions with `"expected_concepts": list[dict]` and question-specific `"ideal_answer": str`
  - Shared `evaluate_against_expectations(question_obj: dict, candidate_answer: str, comm_analysis: dict, ai_engine: str = "Rule-Based Heuristic") -> dict` adding `"matched_expectations": list[str]`, `"missing_expectations": list[str]`, and `"star_breakdown": dict` (for behavioral questions).

- [ ] **Step 1: Write the failing tests in `tests/test_interview_coach.py`**

```python
from utils.interview_coach import _extract_tech_keywords_from_context, generate_interview_questions, evaluate_candidate_answer

def test_extract_tech_keywords_handles_cpp_csharp_nextjs():
    res = _extract_tech_keywords_from_context("Built low-latency trading engines in C++, C#, and Next.js.")
    assert res["tech_lang"] in ("C++", "C#")
    assert res["tech_framework"] in ("Next.Js", "Next.js")

def test_hf_mode_respects_role_focus_and_5_questions():
    qs = generate_interview_questions(
        role="Frontend Engineer / UI",
        category_focus="Behavioral & STAR Leadership Experience",
        resume_context="React TypeScript Redux",
        num_questions=5,
        engine="hf",
    )
    assert len(qs) == 5
    assert all("behavioral" in q["category"].lower() or "star" in q["category"].lower() or "leadership" in q["category"].lower() for q in qs)

def test_expectation_matched_grading_fair_to_frontend_and_reports_missing_expectations():
    qs = generate_interview_questions(role="Frontend Engineer / UI", category_focus="Deep Technical", num_questions=2, engine="offline")
    q = qs[0]
    ans = (
        "In React we separate server state using TanStack Query from client UI state in Zustand. "
        "To prevent unnecessary re-renders, we use selective store subscriptions and memoization, "
        "keeping state co-located in feature modules so bundle size and render latency stay low."
    )
    ev = evaluate_candidate_answer(q, ans, role="Frontend Engineer / UI", engine="offline")
    assert ev["dimension_scores"]["technical_depth"] >= 16
    assert "matched_expectations" in ev and len(ev["matched_expectations"]) >= 2
    assert "missing_expectations" in ev
    assert "ideal_answer" in ev and "redis" not in ev["ideal_answer"].lower()
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pytest tests/test_interview_coach.py -k "cpp_csharp or 5_questions or fair_to_frontend" -v`
Expected: FAIL (`re.error` / length 4 != 5 / low technical_depth / redis in ideal_answer)

- [ ] **Step 3: Fix regex escaping, expand role/focus banks with `expected_concepts` + tailored `ideal_answer`, and implement `evaluate_against_expectations` in `utils/interview_coach.py` & `utils/hf_models.py`**

- In `_extract_tech_keywords_from_context`, use boundary-safe matching (`(?:^|[\s,;/\(\)\[\]])` + `re.escape(tok)` + `(?:$|[\s,;/\(\)\[\]])`) for tokens with `+`, `#`, `.`.
- Expand `OFFLINE_QUESTION_BANK` to cover `technical_backend`, `technical_frontend`, `technical_ml`, `technical_devops`, `technical_general`, and 5+ `behavioral` questions, each carrying `expected_concepts` (list of `{label, terms}`) and a question-specific `ideal_answer`.
- Update `hf_generate_interview_questions` to delegate cleanly to the role/focus-aware bank + resume tech slotting while honoring `category_focus` and `num_questions` up to 6.
- Implement `evaluate_against_expectations` checking each `expected_concepts` item against `candidate_answer` (recording `matched_expectations` and `missing_expectations`), checking STAR (`situation`, `task`, `action`, `result`) specifically on behavioral questions, and routing both `_evaluate_offline` and `hf_evaluate_interview_answer` through it.

- [ ] **Step 4: Run tests to verify they pass**

Run: `pytest tests/test_interview_coach.py -v`
Expected: All PASSED

- [ ] **Step 5: Commit**

```bash
git add utils/interview_coach.py utils/hf_models.py tests/test_interview_coach.py
git commit -m "fix(interview): honor role/focus/count, escape tech regex, and add expectation-matched grading"
```

---

### Task 6: Mock Interview Adaptive Follow-Up Probing & Audio Key Sync

**Files:**
- Modify: `utils/interview_coach.py`
- Modify: `pages/3_Mock_Interview.py:515-715`
- Test: `tests/test_interview_coach.py`

**Interfaces:**
- Consumes from Task 5: `missing_expectations`, `star_breakdown` from `evaluate_candidate_answer`.
- Produces in `utils/interview_coach.py`:
  - `generate_follow_up_question(question_obj: dict, candidate_answer: str, evaluation: dict, api_key: str | None = None, engine: str = "hf") -> dict | None` returning `{"follow_up_question": str, "target_gap": str, "hint": str}` or `None` when `overall_score >= 88` and `missing_expectations` is empty.

- [ ] **Step 1: Write the failing tests in `tests/test_interview_coach.py`**

```python
from utils.interview_coach import generate_follow_up_question

def test_generate_follow_up_targets_missing_expectation():
    q = {
        "id": 1,
        "category": "Technical Architecture",
        "question": "How would you design rate limiting and connection pooling?",
        "key_expectations": ["Rate limiting algorithms (Token Bucket)", "Connection pooling sizing"],
    }
    ev = {
        "overall_score": 64,
        "missing_expectations": ["Rate limiting algorithms (Token Bucket)"],
        "matched_expectations": ["Connection pooling sizing"],
    }
    fu = generate_follow_up_question(q, "I would configure a Postgres pool of 20 connections.", ev, engine="offline")
    assert fu is not None
    assert "rate limiting" in fu["follow_up_question"].lower() or "token bucket" in fu["target_gap"].lower()

def test_generate_follow_up_returns_none_for_elite_complete_answer():
    q = {"id": 1, "category": "Technical", "question": "Test?"}
    ev = {"overall_score": 92, "missing_expectations": [], "matched_expectations": ["All"]}
    assert generate_follow_up_question(q, "Complete thorough answer", ev, engine="offline") is None
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pytest tests/test_interview_coach.py -k "generate_follow_up" -v`
Expected: FAIL with `ImportError: cannot import name 'generate_follow_up_question'`

- [ ] **Step 3: Implement `generate_follow_up_question` in `utils/interview_coach.py` and fix audio sync + follow-up UI in `pages/3_Mock_Interview.py`**

- In `utils/interview_coach.py`, implement `generate_follow_up_question` (using Gemini when `engine == "gemini"` and key present, otherwise deterministic probing targeted at `missing_expectations[0]` or missing STAR component).
- In `pages/3_Mock_Interview.py`:
  - Sync Gemini audio transcription directly to `st.session_state[ans_key]` and `st.rerun()` so the `text_area` displays it immediately.
  - When `audio_val is not None` and no Gemini key is configured and `candidate_text.strip()` is empty, show a clear error/warning asking the candidate to type their response or provide a Gemini key—do NOT submit `"[Audio response recorded...]"` for scoring.
  - After evaluating an answer, compute and store `follow_up` in `st.session_state` and render a **"Follow-Up Probe"** expander/input allowing the candidate to answer the follow-up and re-evaluate combined context.

- [ ] **Step 4: Run tests to verify they pass**

Run: `pytest tests/test_interview_coach.py -v`
Expected: All PASSED

- [ ] **Step 5: Commit**

```bash
git add utils/interview_coach.py pages/3_Mock_Interview.py tests/test_interview_coach.py
git commit -m "feat(interview): add adaptive follow-up probing and fix audio transcription state sync"
```

---

### Task 7: LeetCode Richer GraphQL Telemetry & Sub-Pattern Blind-Spot Engine

**Files:**
- Modify: `utils/leetcode_coach.py:135-408`
- Modify: `pages/4_LeetCode_Coach.py:290-470`
- Test: `tests/test_leetcode_coach.py`

**Interfaces:**
- Produces in `utils/leetcode_coach.py`:
  - Updated `fetch_leetcode_stats(username: str) -> dict` adding `"contest": {"rating": float, "attended": int, "top_pct": float}`, `"recent_submissions": list[dict]`, `"submissions_last_30d": int`, `"recent_titles": list[str]`.
  - Updated `audit_algorithmic_readiness(stats: dict) -> dict` adding `"sub_pattern_coverage": dict[str, dict]` and `"deinflated_pillar_counts": dict[str, int]` while keeping `total_score`, `dimensions`, `radar_data`, `strengths`, `blind_spots`.
  - Updated `generate_practice_roadmap(stats: dict, track: str) -> list[dict]` filtering out `recent_titles` and attaching `"sub_pattern"` and `"priority_reason"`.

- [ ] **Step 1: Write the failing tests in `tests/test_leetcode_coach.py`**

```python
from unittest.mock import patch, MagicMock
from datetime import datetime, timezone
from utils.leetcode_coach import fetch_leetcode_stats, audit_algorithmic_readiness, generate_practice_roadmap

def test_fetch_leetcode_stats_parses_contest_and_recent_submissions():
    recent_ts = str(int(datetime.now(timezone.utc).timestamp()) - 86400)
    mock_body = {"data": {
        "matchedUser": {
            "username": "algo_dev",
            "profile": {"ranking": 42000, "reputation": 10},
            "submitStats": {"acSubmissionNum": [
                {"difficulty": "All", "count": 120},
                {"difficulty": "Easy", "count": 40},
                {"difficulty": "Medium", "count": 65},
                {"difficulty": "Hard", "count": 15},
            ]},
            "tagProblemCounts": {
                "fundamental": [{"tagName": "Array", "problemsSolved": 50}, {"tagName": "String", "problemsSolved": 40}],
                "intermediate": [{"tagName": "Dynamic Programming", "problemsSolved": 18}],
                "advanced": [{"tagName": "Union-Find", "problemsSolved": 0}],
            },
        },
        "userContestRanking": {"rating": 1725.4, "attendedContestsCount": 12, "topPercentage": 9.8},
        "recentAcSubmissionList": [{"title": "Two Sum", "titleSlug": "two-sum", "timestamp": recent_ts, "lang": "python3"}],
    }}
    with patch("utils.leetcode_coach._session.post", return_value=MagicMock(status_code=200, json=lambda: mock_body)):
        stats = fetch_leetcode_stats("algo_dev")
    assert stats["contest"]["rating"] == 1725.4
    assert stats["submissions_last_30d"] == 1
    assert "Two Sum" in stats["recent_titles"]

def test_fetch_leetcode_stats_handles_null_contest_and_recent():
    mock_body = {"data": {
        "matchedUser": {
            "username": "quiet_dev", "profile": {"ranking": 0, "reputation": 0},
            "submitStats": {"acSubmissionNum": [{"difficulty": "All", "count": 10}, {"difficulty": "Easy", "count": 10}, {"difficulty": "Medium", "count": 0}, {"difficulty": "Hard", "count": 0}]},
            "tagProblemCounts": {"fundamental": [], "intermediate": [], "advanced": []},
        },
        "userContestRanking": None,
        "recentAcSubmissionList": None,
    }}
    with patch("utils.leetcode_coach._session.post", return_value=MagicMock(status_code=200, json=lambda: mock_body)):
        stats = fetch_leetcode_stats("quiet_dev")
    assert stats["contest"]["rating"] == 0.0
    assert stats["recent_titles"] == []

def test_roadmap_excludes_recently_solved_and_adds_priority_reason():
    stats = {
        "total_solved": 50, "easy_solved": 30, "medium_solved": 18, "hard_solved": 2, "ranking": 200000,
        "pillar_counts": {"Arrays & Hashing": 30, "Dynamic Programming & Recursion": 2},
        "raw_tag_counts": {"array": 30, "dynamic programming": 2},
        "recent_titles": ["Two Sum"],
    }
    audit = audit_algorithmic_readiness(stats)
    assert "sub_pattern_coverage" in audit
    roadmap = generate_practice_roadmap(stats, track="FAANG / Big Tech 75")
    assert all(p["name"] != "Two Sum" for p in roadmap)
    assert all("priority_reason" in p for p in roadmap)
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pytest tests/test_leetcode_coach.py -k "parses_contest or null_contest or excludes_recently_solved" -v`
Expected: FAIL (`KeyError: 'contest'` / `'Two Sum'` present)

- [ ] **Step 3: Implement extended GraphQL query, de-inflated pillar/sub-pattern scoring, and adaptive roadmap in `utils/leetcode_coach.py` + `pages/4_LeetCode_Coach.py`**

- Update `fetch_leetcode_stats` GraphQL query to request `userContestRanking` and `recentAcSubmissionList(limit: 20)` safely (`or {}`, `or []`).
- In `audit_algorithmic_readiness`, apply overlap dampening when computing effective pillar counts (so `array=50 + string=40 + hash_table=30` doesn't inflate `Arrays & Hashing` to 120 when `total_solved=120`), track `sub_pattern_coverage` (Union-Find, Topological Sort, Shortest Path, Monotonic Stack, Trie, Memoization/2D DP, Bit Manipulation, Intervals), and factor contest rating + `submissions_last_30d` into `global_standing`.
- Expand `ROADMAP_TRACKS` with `sub_pattern` labels, skip `recent_titles`, and sort by weakest pillar + missing sub-pattern + difficulty progression (`priority_reason`).
- Update `pages/4_LeetCode_Coach.py` Tabs 1–3 to show Contest Rating & 30-day activity pills, Sub-Pattern Blind Spots matrix, and `priority_reason` badges (escaped via `html.escape`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `pytest tests/test_leetcode_coach.py -v`
Expected: All PASSED

- [ ] **Step 5: Commit**

```bash
git add utils/leetcode_coach.py pages/4_LeetCode_Coach.py tests/test_leetcode_coach.py
git commit -m "feat(leetcode): add contest/recency GraphQL telemetry, sub-pattern diagnostics, and adaptive roadmaps"
```

---

### Task 8: LeetCode Python `ast` Complexity & Anti-Pattern Analyzer + Final Regression

**Files:**
- Modify: `utils/leetcode_coach.py:409-529`
- Modify: `utils/hf_models.py:448-555`
- Modify: `pages/4_LeetCode_Coach.py:510-545`
- Test: `tests/test_leetcode_coach.py`

**Interfaces:**
- Produces in `utils/leetcode_coach.py`:
  - `analyze_python_ast_complexity(code: str) -> dict | None` returning `{"time_complexity": str, "space_complexity": str, "detected_pattern": str, "optimization_tip": str, "is_optimal": bool, "anti_patterns": list[str], "analysis_method": str}` (returns `None` on `SyntaxError` so multi-language fallback runs cleanly).
  - Updated `analyze_code_complexity` & `hf_analyze_code_complexity` routing valid Python through `analyze_python_ast_complexity` and always populating `anti_patterns` and `analysis_method`.

- [ ] **Step 1: Write the failing tests in `tests/test_leetcode_coach.py`**

```python
from utils.leetcode_coach import analyze_python_ast_complexity, analyze_code_complexity

def test_ast_detects_unmemoized_branching_recursion_exponential():
    code = (
        "def fib(n):\n"
        "    if n <= 1:\n"
        "        return n\n"
        "    return fib(n - 1) + fib(n - 2)\n"
    )
    res = analyze_python_ast_complexity(code)
    assert res is not None
    assert "2^N" in res["time_complexity"]
    assert res["is_optimal"] is False

def test_ast_detects_memoized_recursion_and_sort_inside_loop():
    memo_code = (
        "from functools import lru_cache\n"
        "@lru_cache(None)\n"
        "def fib(n):\n"
        "    if n <= 1: return n\n"
        "    return fib(n-1) + fib(n-2)\n"
    )
    memo_res = analyze_python_ast_complexity(memo_code)
    assert "2^N" not in memo_res["time_complexity"]

    sort_in_loop = (
        "def bad(groups):\n"
        "    for g in groups:\n"
        "        g.sort()\n"
    )
    sort_res = analyze_python_ast_complexity(sort_in_loop)
    assert "N^2 log N" in sort_res["time_complexity"] or "log" in sort_res["time_complexity"]
    assert len(sort_res["anti_patterns"]) >= 1

def test_non_python_cpp_falls_back_cleanly_without_syntax_error():
    cpp_code = "vector<int> twoSum(vector<int>& nums, int target) { for(int i=0;i<nums.size();i++){ for(int j=i+1;j<nums.size();j++){} } }"
    res = analyze_code_complexity(cpp_code, engine="offline")
    assert res["time_complexity"] == "O(N^2)"
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pytest tests/test_leetcode_coach.py -k "ast_detects or non_python_cpp" -v`
Expected: FAIL with `ImportError: cannot import name 'analyze_python_ast_complexity'`

- [ ] **Step 3: Implement `_PythonComplexityVisitor` and `analyze_python_ast_complexity` in `utils/leetcode_coach.py`, wire into `hf_models.py` and `pages/4_LeetCode_Coach.py`**

- Implement `_PythonComplexityVisitor(ast.NodeVisitor)` tracking: max loop nesting depth (`For`, `AsyncFor`, `While`, `ListComp`, `SetComp`, `DictComp`, `GeneratorExp`), `sort()`/`sorted()` calls with current loop depth, `heapq.heappush`/`heappop`, binary-search halving (`// 2` or `>> 1` or `bisect`), self-recursive calls & call count per function + `@lru_cache`/`@cache`/memo dict check, and anti-patterns (`pop(0)`, `insert(0, ...)`, membership `in` on list/non-set inside a loop, `+=` string concat inside a loop).
- Return `None` on `SyntaxError` so `analyze_code_complexity` falls back to brace/indent-aware multi-language heuristics cleanly.
- Update `pages/4_LeetCode_Coach.py` Tab 4 to display `analysis_method` badge and `anti_patterns` callouts (with `html.escape`).

- [ ] **Step 4: Run targeted and full regression test suites**

Run: `pytest -v`
Expected: All existing + new tests PASSED (0 failed)

- [ ] **Step 5: Commit**

```bash
git add utils/leetcode_coach.py utils/hf_models.py pages/4_LeetCode_Coach.py tests/test_leetcode_coach.py
git commit -m "feat(leetcode): add Python AST complexity and anti-pattern analyzer"
```
