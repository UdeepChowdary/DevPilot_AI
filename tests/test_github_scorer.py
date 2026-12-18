"""
Tests for utils/github_scorer.py
Covers: profile completeness scoring, repo quality scoring, score capping,
and the full audit_github_profile() integration pipeline.
"""

import pytest
from utils.github_scorer import (
    score_profile_completeness,
    score_repo_quality,
    audit_github_profile,
)
from utils.github_fetcher import validate_github_username


# ─── score_profile_completeness ───────────────────────────────────────────────

class TestScoreProfileCompleteness:
    def test_full_profile_max_score(self, full_github_profile):
        score, strengths, improvements = score_profile_completeness(full_github_profile)
        assert score == 15.0
        assert len(strengths) > 0
        assert len(improvements) == 0

    def test_empty_profile_near_zero(self, empty_github_profile):
        score, strengths, improvements = score_profile_completeness(empty_github_profile)
        assert score < 5.0
        assert len(improvements) > 0

    def test_bio_present_adds_points(self):
        profile = {"login": "user", "bio": "Python developer building cool apps."}
        score, strengths, _ = score_profile_completeness(profile)
        assert score > 0
        # Bio ≥ 20 chars → 4 pts; shorter bio → 2 pts
        assert score >= 2.0

    def test_no_bio_adds_improvement(self):
        profile = {"login": "user", "bio": None}
        _, _, improvements = score_profile_completeness(profile)
        assert any("bio" in imp.lower() for imp in improvements)

    def test_portfolio_link_adds_points(self):
        profile = {"login": "user", "blog": "https://myportfolio.dev"}
        score, strengths, _ = score_profile_completeness(profile)
        # Blog link = 3 pts
        assert score >= 3.0

    def test_default_avatar_flagged(self):
        profile = {"login": "user", "avatar_url": "https://www.gravatar.com/avatar/?d=identicon"}
        _, _, improvements = score_profile_completeness(profile)
        assert any("avatar" in imp.lower() or "picture" in imp.lower() for imp in improvements)

    def test_custom_avatar_not_flagged(self):
        profile = {
            "login": "user",
            "avatar_url": "https://avatars.githubusercontent.com/u/99999?v=4"
        }
        score, _, improvements = score_profile_completeness(profile)
        assert score >= 2.0
        assert not any("avatar" in imp.lower() for imp in improvements)

    def test_location_adds_points(self):
        profile = {"login": "user", "location": "Bangalore, India"}
        score, strengths, _ = score_profile_completeness(profile)
        assert score >= 2.0
        assert any("location" in s.lower() or "Bangalore" in s for s in strengths)

    def test_company_adds_points(self):
        profile = {"login": "user", "company": "IIT Delhi"}
        score, strengths, _ = score_profile_completeness(profile)
        assert score >= 2.0

    def test_score_never_exceeds_15(self, full_github_profile):
        score, _, _ = score_profile_completeness(full_github_profile)
        assert score <= 15.0

    def test_score_never_negative(self, empty_github_profile):
        score, _, _ = score_profile_completeness(empty_github_profile)
        assert score >= 0.0

    def test_full_name_different_from_login_adds_points(self):
        profile = {"login": "coder99", "name": "Alice Johnson"}
        score, strengths, _ = score_profile_completeness(profile)
        assert score >= 2.0
        assert any("Alice Johnson" in s for s in strengths)


# ─── score_repo_quality ───────────────────────────────────────────────────────

class TestScoreRepoQuality:
    def test_strong_repos_score_high(self, strong_repos):
        score, strengths, improvements, audits = score_repo_quality(strong_repos, [])
        assert score >= 20.0
        assert len(audits) == len(strong_repos)

    def test_weak_repos_score_low(self, weak_repos):
        score, strengths, improvements, audits = score_repo_quality(weak_repos, [])
        assert score < 20.0
        assert len(improvements) > 0

    def test_no_repos_returns_zero(self):
        score, strengths, improvements, audits = score_repo_quality([], [])
        assert score == 0.0
        assert audits == []

    def test_fork_heavy_portfolio_flagged(self, weak_repos):
        # All repos are forks → total_orig=0, total_forks=3
        # Scorer still awards minimum points (2.0 ratio + floor scores for desc/lic/demo)
        forked = [dict(r, fork=True) for r in weak_repos]
        score, _, improvements, _ = score_repo_quality([], forked)
        # Score is low (≤10) and there must be an improvement about original/fork repos
        assert score <= 10.0
        assert any("fork" in imp.lower() or "original" in imp.lower() for imp in improvements)

    def test_high_original_ratio_rewarded(self, strong_repos):
        # 3 original, 0 forks → 100% original ratio
        score, strengths, _, _ = score_repo_quality(strong_repos, [])
        assert any("original" in s.lower() or "ownership" in s.lower() for s in strengths)

    def test_repos_with_demos_rewarded(self, strong_repos):
        score, strengths, _, _ = score_repo_quality(strong_repos, [])
        assert any("demo" in s.lower() or "deploy" in s.lower() or "URL" in s for s in strengths)

    def test_repos_without_demos_flagged(self, weak_repos):
        _, _, improvements, _ = score_repo_quality(weak_repos, [])
        assert any("demo" in imp.lower() or "deploy" in imp.lower() for imp in improvements)

    def test_repo_audit_has_required_keys(self, strong_repos):
        _, _, _, audits = score_repo_quality(strong_repos, [])
        for audit in audits:
            assert "name" in audit
            assert "health_score" in audit

    def test_score_never_exceeds_35(self, strong_repos):
        score, _, _, _ = score_repo_quality(strong_repos, [])
        assert score <= 35.0

    def test_license_presence_rewarded(self, strong_repos):
        score, strengths, _, _ = score_repo_quality(strong_repos, [])
        assert any("license" in s.lower() or "open-source" in s.lower() for s in strengths)

    def test_topics_presence_rewarded(self, strong_repos):
        score, strengths, _, _ = score_repo_quality(strong_repos, [])
        assert any("topic" in s.lower() or "tag" in s.lower() for s in strengths)


# ─── audit_github_profile (integration) ─────────────────────────────────────

class TestAuditGithubProfile:
    def _make_profile_data(self, profile, repos, forked_repos=None, language_bytes=None, stats=None):
        return {
            "profile": profile,
            "original_repos": repos,
            "forked_repos": forked_repos or [],
            "language_bytes": language_bytes or {"Python": 50000, "JavaScript": 20000},
            "language_repo_counts": {"Python": len(repos), "JavaScript": 1},
        }

    def test_returns_required_keys(self, full_github_profile, strong_repos):
        data = self._make_profile_data(full_github_profile, strong_repos)
        result = audit_github_profile(data)
        assert "total_score" in result
        assert "grade" in result
        assert "dimensions" in result          # function uses 'dimensions', not 'dimension_scores'
        assert "strengths" in result
        assert "improvements" in result

    def test_total_score_in_valid_range(self, full_github_profile, strong_repos):
        data = self._make_profile_data(full_github_profile, strong_repos)
        result = audit_github_profile(data)
        assert 0 <= result["total_score"] <= 100

    def test_strong_profile_scores_high(self, full_github_profile, strong_repos):
        data = self._make_profile_data(full_github_profile, strong_repos)
        result = audit_github_profile(data)
        # Full profile + strong repos → profile(15) + repo_quality(>20) + lang(>10) ≥ 40
        assert result["total_score"] >= 40

    def test_empty_profile_scores_low(self, empty_github_profile, weak_repos):
        data = self._make_profile_data(empty_github_profile, weak_repos)
        result = audit_github_profile(data)
        assert result["total_score"] < 50

    def test_grade_assigned(self, full_github_profile, strong_repos):
        data = self._make_profile_data(full_github_profile, strong_repos)
        result = audit_github_profile(data)
        # Function returns descriptive emoji grade strings
        valid_grades = [
            "⭐ Silicon Valley Ready",
            "🚀 Strong Placement Candidate",
            "⚡ Emerging Developer",
            "🛠️ Needs Polish & Structure",
        ]
        assert result["grade"] in valid_grades

    def test_action_plan_present(self, empty_github_profile, weak_repos):
        data = self._make_profile_data(empty_github_profile, weak_repos)
        result = audit_github_profile(data)
        # Should have a prioritized action plan for weak profiles
        assert "action_plan" in result or "improvements" in result

    def test_score_never_exceeds_100(self, full_github_profile, strong_repos):
        # Even best case profile should not exceed 100
        strong_repos_extended = strong_repos * 4  # many strong repos
        data = self._make_profile_data(
            full_github_profile, strong_repos_extended,
            stats={
                "original_repo_count": 12,
                "forked_repo_count": 0,
                "total_stars": 200,
                "total_forks": 50,
                "followers": 500,
                "last_push": "2024-09-01T00:00:00Z",
                "active_repos_last_quarter": 10,
            }
        )
        result = audit_github_profile(data)
        assert result["total_score"] <= 100

    def test_dimension_scores_sum_to_total(self, full_github_profile, strong_repos):
        data = self._make_profile_data(full_github_profile, strong_repos)
        result = audit_github_profile(data)
        # 'dimensions' is a dict of dicts; sum the 'score' values from each
        dims = result.get("dimensions", {})
        if dims:
            total_from_dims = sum(d["score"] for d in dims.values())
            # Allow small floating point tolerance
            assert abs(total_from_dims - result["total_score"]) <= 1.0


class TestValidateGitHubUsername:
    def test_valid_usernames_accepted(self):
        assert validate_github_username("torvalds") == "torvalds"
        assert validate_github_username("octocat-123") == "octocat-123"
        assert validate_github_username("UdeepChowdary") == "UdeepChowdary"

    def test_empty_username_rejected(self):
        with pytest.raises(ValueError, match="cannot be empty"):
            validate_github_username("")
        with pytest.raises(ValueError, match="cannot be empty"):
            validate_github_username("   ")

    def test_path_traversal_rejected(self):
        with pytest.raises(ValueError, match="Invalid GitHub username"):
            validate_github_username("../orgs/google")
        with pytest.raises(ValueError, match="Invalid GitHub username"):
            validate_github_username("user/repo")

    def test_invalid_characters_rejected(self):
        with pytest.raises(ValueError, match="Invalid GitHub username"):
            validate_github_username("user?query=1")
        with pytest.raises(ValueError, match="Invalid GitHub username"):
            validate_github_username("<script>alert(1)</script>")
        with pytest.raises(ValueError, match="Invalid GitHub username"):
            validate_github_username("user name")

    def test_hyphen_rules_enforced(self):
        with pytest.raises(ValueError, match="Invalid GitHub username"):
            validate_github_username("-invalid")
        with pytest.raises(ValueError, match="Invalid GitHub username"):
            validate_github_username("invalid-")
        with pytest.raises(ValueError, match="Invalid GitHub username"):
            validate_github_username("invalid--doublehyphen")

    def test_length_limit_enforced(self):
        too_long = "a" * 40
        with pytest.raises(ValueError, match="Invalid GitHub username"):
            validate_github_username(too_long)


def test_analyze_readme_structure_detects_engineering_sections():
    from utils.github_fetcher import analyze_readme_structure

    md = (
        "# Project\n## Architecture\nMicroservices diagram.\n"
        "## Installation\n```bash\npip install -r requirements.txt\n```\n"
        "## Usage\nRun app.\n![demo](https://img.png)\n" + ("word " * 120)
    )
    res = analyze_readme_structure(md)
    assert res["readme_score"] >= 70
    assert "architecture" in res["sections"]
    assert "setup" in res["sections"]
    assert "usage" in res["sections"]


def test_inspect_repo_engineering_detects_tests_ci_and_commit_cadence():
    from unittest.mock import patch, MagicMock
    from utils.github_fetcher import inspect_repo_engineering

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
    from unittest.mock import patch, MagicMock
    from utils.github_fetcher import inspect_repo_engineering

    empty_resp = MagicMock(status_code=409)
    readme_resp = MagicMock(status_code=404)
    commits_resp = MagicMock(status_code=409)
    with patch("utils.github_fetcher._session.get", side_effect=[empty_resp, readme_resp, commits_resp]):
        res = inspect_repo_engineering("octocat", "empty-repo")
    assert res["deep_inspected"] is False
    assert res["has_tests"] is False


def test_fetch_complete_github_data_respects_low_rate_limit():
    from unittest.mock import patch
    from utils.github_fetcher import fetch_complete_github_data

    profile = {"login": "octocat", "_rate_limit_remaining": "8"}
    repos = [{"name": "r1", "fork": False, "stargazers_count": 5, "default_branch": "main", "size": 100}]
    with patch("utils.github_fetcher.get_user_profile", return_value=profile), \
         patch("utils.github_fetcher.get_user_repos", return_value=repos), \
         patch("utils.github_fetcher.get_repo_languages", return_value={"Python": 1000}), \
         patch("utils.github_fetcher.inspect_repo_engineering") as mock_deep:
        data = fetch_complete_github_data("octocat")
    mock_deep.assert_not_called()
    assert data["deep_inspection_status"] == "skipped_rate_limit"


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


def test_inspect_repo_engineering_falls_back_to_contents_when_tree_truncated():
    from unittest.mock import patch, MagicMock
    from utils.github_fetcher import inspect_repo_engineering

    tree_resp = MagicMock(status_code=200, json=lambda: {"truncated": True, "tree": []})
    contents_resp = MagicMock(status_code=200, json=lambda: [
        {"name": "tests", "type": "dir"},
        {"name": "Dockerfile", "type": "file"},
        {"name": "requirements.txt", "type": "file"},
    ])
    readme_resp = MagicMock(status_code=404)
    commits_resp = MagicMock(status_code=404)
    with patch("utils.github_fetcher._session.get", side_effect=[tree_resp, contents_resp, readme_resp, commits_resp]):
        res = inspect_repo_engineering("octocat", "large-repo")
    assert res["deep_inspected"] is True
    assert res["has_tests"] is True
    assert res["has_container_or_deploy"] is True
    assert res["has_dependency_manifest"] is True


def test_fetch_complete_github_data_accounts_for_spent_language_calls_and_403():
    from unittest.mock import patch
    from utils.github_fetcher import fetch_complete_github_data

    profile = {"login": "octocat", "_rate_limit_remaining": "18"}
    repos = [
        {"name": f"r{i}", "fork": False, "stargazers_count": 5 - i, "default_branch": "main", "size": 100}
        for i in range(5)
    ]
    with patch("utils.github_fetcher.get_user_profile", return_value=profile), \
         patch("utils.github_fetcher.get_user_repos", return_value=repos), \
         patch("utils.github_fetcher.get_repo_languages", return_value={"Python": 1000}), \
         patch("utils.github_fetcher.inspect_repo_engineering") as mock_deep:
        data = fetch_complete_github_data("octocat")
    mock_deep.assert_not_called()
    assert data["deep_inspection_status"] == "skipped_rate_limit"


def test_github_tab4_critique_does_not_call_st_rerun():
    import ast
    from pathlib import Path

    page_path = Path(__file__).resolve().parent.parent / "pages" / "2_GitHub_Analyzer.py"
    source = page_path.read_text(encoding="utf-8")
    tree = ast.parse(source)

    rerun_lines = []
    for node in ast.walk(tree):
        if isinstance(node, ast.With):
            for item in node.items:
                ctx = item.context_expr
                if (
                    isinstance(ctx, ast.Subscript)
                    and isinstance(ctx.value, ast.Name)
                    and ctx.value.id == "tabs"
                    and isinstance(ctx.slice, ast.Constant)
                    and ctx.slice.value == 3
                ):
                    for sub in ast.walk(node):
                        if (
                            isinstance(sub, ast.Call)
                            and isinstance(sub.func, ast.Attribute)
                            and isinstance(sub.func.value, ast.Name)
                            and sub.func.value.id == "st"
                            and sub.func.attr == "rerun"
                        ):
                            rerun_lines.append(sub.lineno)

    assert rerun_lines == [], f"st.rerun() inside tabs[3] resets active tab to Tab 1 at lines {rerun_lines}"


def test_rule_based_critique_no_fabricated_metrics_and_uses_repo_signals():
    from utils.github_ai_reviewer import generate_rule_based_critique

    profile_data = {
        "profile": {"login": "dev", "name": "Dev"},
        "stats": {"original_repo_count": 2},
        "language_bytes": {"JavaScript": 12000, "HTML": 4000},
        "top_repos": [
            {
                "name": "algoVizZZ",
                "language": "JavaScript",
                "description": "Interactive sorting and graph algorithm visualizer",
                "stargazers_count": 1,
                "forks_count": 0,
                "homepage": "",
            },
        ],
        "deep_inspections": {
            "algoVizZZ": {
                "has_tests": True,
                "has_ci": False,
                "has_container_or_deploy": False,
                "readme_score": 68,
            },
        },
    }
    audit_data = {"total_score": 64}

    critique = generate_rule_based_critique(profile_data, audit_data)
    all_text = " ".join(
        [critique.get("executive_summary", ""), critique.get("elevator_pitch", ""), critique.get("capstone_recommendation", "")]
        + [b.get("bullet_xyz", "") for b in critique.get("resume_bullets", [])]
        + critique.get("interview_talking_points", [])
    )

    assert "35%" not in all_text
    assert "~35%" not in all_text
    assert "scalable backends" not in all_text.lower()
    assert critique["resume_bullets"][0]["language"] == "JavaScript"
    assert "automated test" in critique["resume_bullets"][0]["bullet_xyz"].lower() or "test" in critique["resume_bullets"][0]["bullet_xyz"].lower()
    assert any("algoVizZZ" in tp and "JavaScript" in tp for tp in critique["interview_talking_points"])


def test_inspect_repo_engineering_fetches_up_to_100_and_exact_total_via_link_header():
    from unittest.mock import patch, MagicMock
    from utils.github_fetcher import inspect_repo_engineering

    # Case 1: 33 commits on main -> fetched in single per_page=100 call without 30 cap
    commits_33 = [
        {"commit": {"message": f"feat: change {i}", "author": {"date": f"2026-12-{(i % 28) + 1:02d}T10:00:00Z"}}}
        for i in range(33)
    ]
    tree_resp = MagicMock(status_code=200, json=lambda: {"truncated": False, "tree": []})
    readme_resp = MagicMock(status_code=404)
    commits_resp_33 = MagicMock(status_code=200, headers={}, json=lambda: commits_33)

    with patch("utils.github_fetcher._session.get", side_effect=[tree_resp, readme_resp, commits_resp_33]) as mock_get:
        res_33 = inspect_repo_engineering("octocat", "demo-33", default_branch="main")

    commit_call_kwargs = mock_get.call_args_list[2].kwargs
    assert commit_call_kwargs["params"]["per_page"] >= 100
    assert commit_call_kwargs["params"]["sha"] == "main"
    assert res_33["commit_count_sampled"] == 33
    assert res_33["commit_count_total"] == 33
    assert res_33["commit_count_is_exact"] is True

    # Case 2: >100 commits on main -> Link rel="last" triggers per_page=1 exact count lookup (142 commits)
    commits_100 = [
        {"commit": {"message": f"feat: item {i}", "author": {"date": "2026-12-01T10:00:00Z"}}}
        for i in range(100)
    ]
    commits_resp_100 = MagicMock(
        status_code=200,
        headers={"Link": '<https://api.github.com/repos/o/r/commits?sha=main&per_page=100&page=2>; rel="last"'},
        json=lambda: commits_100,
    )
    count_resp_142 = MagicMock(
        status_code=200,
        headers={"Link": '<https://api.github.com/repos/o/r/commits?sha=main&per_page=1&page=142>; rel="last"'},
        json=lambda: [commits_100[0]],
    )
    with patch("utils.github_fetcher._session.get", side_effect=[tree_resp, readme_resp, commits_resp_100, count_resp_142]):
        res_142 = inspect_repo_engineering("octocat", "demo-142", default_branch="main")

    assert res_142["commit_count_sampled"] == 100
    assert res_142["commit_count_total"] == 142
    assert res_142["commit_count_is_exact"] is True






