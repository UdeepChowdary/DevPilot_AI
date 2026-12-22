"""Endpoint & middleware tests for DevPilot AI v4.0.0 FastAPI backend."""

from __future__ import annotations

import base64
import json
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from backend.main import app
from utils.firebase_client import _parse_service_account_json
from utils.gemini_client import transcribe_audio

client = TestClient(app)


class TestSystemAndAuth:
    def test_health_endpoint(self):
        resp = client.get("/api/v1/health")
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "ok"
        assert body["version"] == "4.0.0"
        assert body["ml_mode"] in {"lean", "local-ml"}
        assert isinstance(body["firebase_configured"], bool)

    def test_user_state_requires_bearer_token(self):
        resp = client.get("/api/v1/user/state")
        assert resp.status_code == 401

    def test_user_state_returns_all_modules_with_valid_token(self):
        with patch("backend.deps.ensure_firebase_app", return_value=True), \
             patch("firebase_admin.auth.verify_id_token", return_value={"uid": "u_test_1"}), \
             patch("backend.routers.system.load_all_user_data", return_value={"resume": {"ats": {"total": 84}}}):
            resp = client.get(
                "/api/v1/user/state",
                headers={"Authorization": "Bearer valid-fake-token"},
            )
        assert resp.status_code == 200
        assert resp.json()["uid"] == "u_test_1"
        assert resp.json()["modules"]["resume"]["ats"]["total"] == 84

    def test_put_user_state_rejects_unknown_module(self):
        with patch("backend.deps.ensure_firebase_app", return_value=True), \
             patch("firebase_admin.auth.verify_id_token", return_value={"uid": "u_test_1"}):
            resp = client.put(
                "/api/v1/user/state/invalid_mod",
                json={"x": 1},
                headers={"Authorization": "Bearer valid-fake-token"},
            )
        assert resp.status_code == 400

    def test_parse_service_account_json_raw_and_base64(self):
        sample = {
            "type": "service_account",
            "project_id": "demo-proj",
            "client_email": "sa@demo-proj.iam.gserviceaccount.com",
            "private_key": "-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----\\n",
        }
        raw = json.dumps(sample)
        b64 = base64.b64encode(raw.encode("utf-8")).decode("utf-8")

        parsed_raw = _parse_service_account_json(raw)
        parsed_b64 = _parse_service_account_json(b64)
        assert parsed_raw is not None and "\nABC\n" in parsed_raw["private_key"]
        assert parsed_b64 is not None and parsed_b64["client_email"] == sample["client_email"]
        assert _parse_service_account_json("not-json-at-all") is None


class TestResumeEndpoints:
    def test_analyze_txt_resume_and_export_pdf(self):
        resume_txt = (
            "EXPERIENCE\n"
            "- Built FastAPI REST services in Python reducing latency by 35%.\n"
            "- Deployed PostgreSQL and Docker pipelines on AWS.\n\n"
            "SKILLS\n"
            "Python, FastAPI, PostgreSQL, Docker, AWS\n\n"
            "EDUCATION\n"
            "B.Tech Computer Science\n"
        )
        resp = client.post(
            "/api/v1/resume/analyze",
            files={"file": ("resume.txt", resume_txt.encode("utf-8"), "text/plain")},
            data={"jd_text": "Seeking Python FastAPI engineer with PostgreSQL and Docker experience.", "enhancement_mode": "rule_based"},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["filename"] == "resume.txt"
        assert body["jd_provided"] is True
        assert 0 <= body["ats"]["total"] <= 100
        assert "experience" in body["sections"]
        assert len(body["enhanced_bullets"]) >= 1

        pdf_resp = client.post("/api/v1/resume/export/pdf", json=body)
        assert pdf_resp.status_code == 200
        assert pdf_resp.headers["content-type"] == "application/pdf"
        assert pdf_resp.content.startswith(b"%PDF")

    def test_analyze_rejects_unsupported_extension(self):
        resp = client.post(
            "/api/v1/resume/analyze",
            files={"file": ("malware.exe", b"nope", "application/octet-stream")},
        )
        assert resp.status_code == 400

    def test_enhance_bullets_endpoint(self):
        resp = client.post(
            "/api/v1/resume/enhance-bullets",
            json={"bullets": ["worked on a React dashboard for students"], "mode": "rule_based"},
        )
        assert resp.status_code == 200
        assert resp.json()["mode_used"] == "rule_based"
        assert len(resp.json()["bullets"]) == 1


class TestGitHubEndpoints:
    def test_analyze_critique_and_pdf_with_mocked_fetch(self):
        fake_data = {
            "profile": {"login": "octocat", "name": "Octo Cat", "followers": 10, "public_repos": 2},
            "all_repos": [],
            "original_repos": [
                {
                    "name": "algoVizZZ",
                    "full_name": "octocat/algoVizZZ",
                    "html_url": "https://github.com/octocat/algoVizZZ",
                    "description": "Interactive sorting and graph algorithm visualizer",
                    "language": "JavaScript",
                    "stargazers_count": 3,
                    "forks_count": 1,
                    "fork": False,
                    "pushed_at": "2026-12-10T00:00:00Z",
                }
            ],
            "forked_repos": [],
            "top_repos": [
                {
                    "name": "algoVizZZ",
                    "language": "JavaScript",
                    "description": "Interactive sorting and graph algorithm visualizer",
                    "stargazers_count": 3,
                    "forks_count": 1,
                }
            ],
            "language_bytes": {"JavaScript": 20000},
            "language_repo_counts": {"JavaScript": 1},
            "deep_inspections": {
                "algoVizZZ": {
                    "deep_inspected": True,
                    "has_tests": True,
                    "has_ci": False,
                    "has_container_or_deploy": False,
                    "has_dependency_manifest": True,
                    "readme_score": 80,
                    "commit_count_sampled": 33,
                    "commit_count_total": 33,
                    "commit_count_is_exact": True,
                    "active_days_span": 64,
                }
            },
            "deep_inspection_status": "complete",
            "stats": {
                "total_public_repos": 1,
                "original_repo_count": 1,
                "forked_repo_count": 0,
                "total_stars": 3,
                "total_forks": 1,
                "total_open_issues": 0,
                "repos_with_description": 1,
                "repos_with_license": 1,
                "repos_with_homepage": 0,
                "repos_with_topics": 1,
            },
        }
        with patch("backend.routers.github.fetch_complete_github_data", return_value=fake_data):
            resp = client.post("/api/v1/github/analyze", json={"username": "octocat"})
        assert resp.status_code == 200
        payload = resp.json()
        assert 0 <= payload["audit"]["total_score"] <= 100

        crit_resp = client.post(
            "/api/v1/github/critique",
            json={"profile_data": payload["data"], "audit_data": payload["audit"], "engine": "hf"},
        )
        assert crit_resp.status_code == 200
        assert crit_resp.json()["resume_bullets"][0]["language"] == "JavaScript"

        pdf_resp = client.post(
            "/api/v1/github/export/pdf",
            json={"gh_data": payload["data"], "audit": payload["audit"]},
        )
        assert pdf_resp.status_code == 200
        assert pdf_resp.content.startswith(b"%PDF")


class TestInterviewEndpoints:
    def test_questions_evaluate_summarize_and_pdf(self):
        q_resp = client.post(
            "/api/v1/interview/questions",
            json={
                "role": "Backend Engineer / Systems",
                "category_focus": "Deep Technical Architecture & System Design",
                "resume_context": "Python FastAPI PostgreSQL Redis Docker",
                "num_questions": 2,
                "engine": "hf",
            },
        )
        assert q_resp.status_code == 200
        questions = q_resp.json()["questions"]
        assert len(questions) == 2

        ev_resp = client.post(
            "/api/v1/interview/evaluate",
            json={
                "question_obj": questions[0],
                "candidate_answer": "I used PostgreSQL indexing, Redis caching, and load benchmarks reducing p95 latency from 220ms to 85ms.",
                "role": "Backend Engineer / Systems",
                "engine": "hf",
                "include_follow_up": True,
            },
        )
        assert ev_resp.status_code == 200
        ev = ev_resp.json()["evaluation"]
        assert 0 <= ev["overall_score"] <= 100

        sum_resp = client.post(
            "/api/v1/interview/summarize",
            json={"evaluations": [ev], "role": "Backend Engineer / Systems"},
        )
        assert sum_resp.status_code == 200
        session = sum_resp.json()

        pdf_resp = client.post("/api/v1/interview/export/pdf", json={"session": session})
        assert pdf_resp.status_code == 200
        assert pdf_resp.content.startswith(b"%PDF")

    def test_transcribe_requires_gemini_key(self):
        resp = client.post(
            "/api/v1/interview/transcribe",
            files={"audio": ("answer.webm", b"fake-webm-bytes", "audio/webm")},
        )
        assert resp.status_code == 400

    def test_transcribe_with_key_and_key_redaction(self):
        with patch("backend.routers.interview.transcribe_audio", return_value="Hello world answer"):
            resp = client.post(
                "/api/v1/interview/transcribe",
                headers={"X-Gemini-Api-Key": "AIzaTestKey123"},
                files={"audio": ("answer.webm", b"fake-webm-bytes", "audio/webm;codecs=opus")},
            )
        assert resp.status_code == 200
        assert resp.json()["transcript"] == "Hello world answer"

        # Verify API key redaction in transcribe_audio error logging
        bad_client = MagicMock()
        bad_client.models.generate_content.side_effect = RuntimeError("Failed with key=AIzaSecret999 and AIzaSecret999")
        with patch("utils.gemini_client._get_client", return_value=("new", bad_client)), \
             patch("utils.gemini_client.logger.error") as mock_log:
            out = transcribe_audio(b"abc", "audio/webm;codecs=opus", api_key="AIzaSecret999")
        assert out is None
        logged = " ".join(str(a) for a in mock_log.call_args[0])
        assert "AIzaSecret999" not in logged


class TestLeetCodeEndpoints:
    def test_manual_mode_unranked_and_complexity_and_pdf(self):
        m_resp = client.post(
            "/api/v1/leetcode/manual",
            json={"easy": 40, "medium": 50, "hard": 10},
        )
        assert m_resp.status_code == 200
        data = m_resp.json()
        assert data["stats"]["ranking"] == 0
        assert data["stats"]["is_self_reported"] is True
        assert data["stats"]["total_solved"] == 100

        c_resp = client.post(
            "/api/v1/leetcode/complexity",
            json={
                "code_snippet": "def search(nums, t):\n    l, r = 0, len(nums) - 1\n    while l <= r:\n        m = (l + r) // 2\n        if nums[m] == t: return m\n        elif nums[m] < t: l = m + 1\n        else: r = m - 1\n    return -1\n",
                "engine": "offline",
            },
        )
        assert c_resp.status_code == 200
        assert c_resp.json()["time_complexity"] == "O(log N)"

        pdf_resp = client.post(
            "/api/v1/leetcode/export/pdf",
            json={"stats": data["stats"], "audit": data["audit"], "roadmap": data["roadmap"]},
        )
        assert pdf_resp.status_code == 200
        assert pdf_resp.content.startswith(b"%PDF")


class TestDashboardEndpoints:
    def test_defaults_readiness_strategy_pipeline_and_dossier_pdf(self):
        d_resp = client.get("/api/v1/dashboard/defaults")
        assert d_resp.status_code == 200
        defaults = d_resp.json()
        assert "milestones" in defaults and "company_tiers" in defaults

        r_resp = client.post(
            "/api/v1/dashboard/readiness",
            json={"resume_score": 85, "github_score": 78, "interview_score": 72, "leetcode_score": 80},
        )
        assert r_resp.status_code == 200
        readiness = r_resp.json()
        assert 0 <= readiness["composite_score"] <= 100

        s_resp = client.post(
            "/api/v1/dashboard/strategy",
            json={"placement_data": readiness, "engine": "hf"},
        )
        assert s_resp.status_code == 200
        assert len(s_resp.json()["sprint_plan"]) == 4

        sample_apps = defaults["sample_pipeline"]
        mp_resp = client.post("/api/v1/dashboard/milestones/progress", json={"milestones": defaults["milestones"]})
        assert mp_resp.status_code == 200

        pa_resp = client.post("/api/v1/dashboard/pipeline/analytics", json={"applications": sample_apps})
        assert pa_resp.status_code == 200
        assert pa_resp.json()["total"] == len(sample_apps)

        imp_resp = client.post(
            "/api/v1/dashboard/pipeline/import-json",
            json={"raw_json": json.dumps(sample_apps)},
        )
        assert imp_resp.status_code == 200
        assert imp_resp.json()["count"] == len(sample_apps)

        csv_resp = client.post("/api/v1/dashboard/pipeline/export-csv", json={"applications": sample_apps})
        assert csv_resp.status_code == 200
        assert "company,role,tier" in csv_resp.text

        pdf_resp = client.post(
            "/api/v1/dashboard/export/pdf",
            json={
                "candidate_name": "Dev Candidate",
                "readiness": readiness,
                "milestones_progress": mp_resp.json(),
                "pipeline_analytics": pa_resp.json(),
                "applications": sample_apps,
            },
        )
        assert pdf_resp.status_code == 200
        assert pdf_resp.content.startswith(b"%PDF")


class TestSecurityAndRateLimit:
    def test_security_headers_present_on_api_responses(self):
        resp = client.get("/api/v1/dashboard/defaults")
        assert resp.status_code == 200
        assert resp.headers.get("x-content-type-options") == "nosniff"
        assert resp.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
        assert resp.headers.get("cache-control") == "no-store"

    def test_rate_limit_blocks_excess_requests_with_cors(self):
        import backend.main as main_mod

        with main_mod._RATE_LOCK:
            main_mod._REQUEST_LOG.clear()
        with patch.object(main_mod, "_RATE_LIMIT_GENERAL", 2):
            r1 = client.get("/api/v1/dashboard/defaults", headers={"X-Forwarded-For": "203.0.113.10"})
            r2 = client.get("/api/v1/dashboard/defaults", headers={"X-Forwarded-For": "203.0.113.10"})
            r3 = client.get(
                "/api/v1/dashboard/defaults",
                headers={
                    "X-Forwarded-For": "203.0.113.10",
                    "Origin": "http://localhost:3000",
                },
            )
            health = client.get("/api/v1/health", headers={"X-Forwarded-For": "203.0.113.10"})
        with main_mod._RATE_LOCK:
            main_mod._REQUEST_LOG.clear()

        assert r1.status_code == 200
        assert r2.status_code == 200
        assert r3.status_code == 429
        assert r3.headers.get("retry-after") == "60"
        assert r3.headers.get("access-control-allow-origin") == "http://localhost:3000"
        assert health.status_code == 200


class TestFeedbackFixesV402:
    def test_ast_sorted_in_for_iterable_is_not_sorting_inside_loop(self):
        from utils.leetcode_coach import analyze_python_ast_complexity

        code_iterable = (
            "def f(nums):\n"
            "    total = 0\n"
            "    for x in sorted(nums):\n"
            "        total += x\n"
            "    return total\n"
        )
        res = analyze_python_ast_complexity(code_iterable)
        assert res is not None
        assert res["time_complexity"] == "O(N log N)"
        assert res["detected_pattern"] != "Sorting Inside Loop"
        assert res["is_optimal"] is True
        assert not any("Sorting inside a loop" in a for a in res["anti_patterns"])

    def test_ast_sorted_inside_list_comprehension_iterable(self):
        from utils.leetcode_coach import analyze_python_ast_complexity

        res = analyze_python_ast_complexity("def f(nums):\n    return [x * 2 for x in sorted(nums)]\n")
        assert res is not None
        assert res["time_complexity"] == "O(N log N)"
        assert res["detected_pattern"] != "Sorting Inside Loop"

    def test_ast_sorted_inside_loop_body_still_flagged(self):
        from utils.leetcode_coach import analyze_python_ast_complexity

        code_body = (
            "def f(nums):\n"
            "    for i in range(len(nums)):\n"
            "        _ = sorted(nums)\n"
        )
        res = analyze_python_ast_complexity(code_body)
        assert res is not None
        assert res["time_complexity"] == "O(N^2 log N)"
        assert res["detected_pattern"] == "Sorting Inside Loop"
        assert res["is_optimal"] is False

    def test_github_unauthenticated_cache_avoids_duplicate_fetch(self):
        import backend.routers.github as gh_router

        with gh_router._GH_CACHE_LOCK:
            gh_router._GH_CACHE.clear()

        fake_data = {
            "profile": {"login": "octocat"},
            "repos": [],
            "language_bytes": {},
            "stats": {},
        }
        fake_audit = {
            "total_score": 70,
            "grade": "B",
            "verdict": "Solid",
            "dimensions": {},
            "red_flags": [],
            "green_flags": [],
            "action_checklist": [],
            "repo_audits": [],
        }

        with patch("backend.routers.github.fetch_complete_github_data", return_value=fake_data) as mock_fetch, \
             patch("backend.routers.github.audit_github_profile", return_value=fake_audit), \
             patch("backend.routers.github.generate_markdown_report", return_value="# report"):
            r1 = client.post("/api/v1/github/analyze", json={"username": "octocat", "max_deep_repos": 5})
            r2 = client.post("/api/v1/github/analyze", json={"username": "OctoCat", "max_deep_repos": 5})
            # Requests supplying a user PAT bypass the shared public cache
            r3 = client.post(
                "/api/v1/github/analyze",
                json={"username": "octocat", "max_deep_repos": 5},
                headers={"X-GitHub-Token": "ghp_test_token"},
            )

        with gh_router._GH_CACHE_LOCK:
            gh_router._GH_CACHE.clear()

        assert r1.status_code == 200
        assert r2.status_code == 200
        assert r3.status_code == 200
        assert mock_fetch.call_count == 2
