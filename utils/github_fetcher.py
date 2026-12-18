"""
🐙 GitHub Fetcher Utility — DevPilot AI
Fetches GitHub user profiles, repositories, language statistics, and repo health metrics
using GitHub REST API v3 with optional Personal Access Token (PAT) support.
Includes retry logic for transient errors and pagination for users with 100+ repos.
"""

import logging
import os
import re
from datetime import datetime
from typing import Dict, List, Any, Optional

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

logger = logging.getLogger(__name__)

GITHUB_API_BASE = "https://api.github.com"


def _build_session() -> requests.Session:
    """Build a requests.Session with exponential backoff retry on transient errors."""
    session = requests.Session()
    retry = Retry(
        total=3,
        backoff_factor=0.5,          # 0.5s, 1s, 2s between retries
        status_forcelist=[500, 502, 503, 504],
        allowed_methods=["GET"],
        raise_on_status=False,
    )
    adapter = HTTPAdapter(max_retries=retry)
    session.mount("https://", adapter)
    session.mount("http://", adapter)
    return session


_session = _build_session()


def _get_headers(token: Optional[str] = None) -> Dict[str, str]:
    """Build request headers with optional authentication."""
    headers = {
        "Accept": "application/vnd.github.v3+json",
        "User-Agent": "DevPilot-AI-Dashboard",
    }
    # Priority: explicitly passed token -> Streamlit session_state -> Streamlit secrets -> environment variable
    auth_token = token
    if not auth_token:
        try:
            import streamlit as st
            auth_token = st.session_state.get("github_token")
            if not auth_token and hasattr(st, "secrets") and "GITHUB_TOKEN" in st.secrets:
                auth_token = str(st.secrets["GITHUB_TOKEN"]).strip()
        except Exception:
            pass
    if not auth_token:
        auth_token = os.getenv("GITHUB_TOKEN")
    if auth_token and auth_token.strip():
        headers["Authorization"] = f"token {auth_token.strip()}"
    return headers


GITHUB_USERNAME_REGEX = re.compile(r"^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$")
GITHUB_REPO_REGEX = re.compile(r"^[a-zA-Z0-9_\-\.]{1,100}$")


def validate_github_username(username: str) -> str:
    """Validate that the GitHub username strictly adheres to GitHub handle specifications."""
    clean = (username or "").strip()
    if not clean:
        raise ValueError("GitHub username cannot be empty.")
    if "/" in clean or "\\" in clean or ".." in clean or not GITHUB_USERNAME_REGEX.match(clean):
        raise ValueError(
            "Invalid GitHub username. Username must contain only alphanumeric characters and single hyphens, "
            "cannot start or end with a hyphen, and must be at most 39 characters."
        )
    return clean


def validate_repo_name(repo_name: str) -> str:
    """Validate that repository name contains only allowed safe characters and no path traversal."""
    clean = (repo_name or "").strip()
    if not clean or clean in (".", "..") or "/" in clean or "\\" in clean:
        raise ValueError(f"Invalid repository name: {repo_name}")
    if not GITHUB_REPO_REGEX.match(clean):
        raise ValueError(f"Invalid repository name: {repo_name}")
    return clean


def get_user_profile(username: str, token: Optional[str] = None) -> Dict[str, Any]:
    """
    Fetch public profile metadata for a given GitHub username.
    Returns profile dict or raises an exception with a user-friendly message.
    """
    clean_username = validate_github_username(username)

    url = f"{GITHUB_API_BASE}/users/{clean_username}"
    response = _session.get(url, headers=_get_headers(token), timeout=12)

    rate_limit_remaining = response.headers.get("X-RateLimit-Remaining")

    if response.status_code == 200:
        data = response.json()
        data["_rate_limit_remaining"] = rate_limit_remaining
        return data
    elif response.status_code == 404:
        raise ValueError(f"GitHub user '{clean_username}' was not found. Please check the username spelling.")
    elif response.status_code == 403:
        raise PermissionError(
            "GitHub API rate limit exceeded. Please provide a GitHub Personal Access Token (PAT) "
            "in the sidebar to unlock 5,000 requests/hour."
        )
    else:
        raise RuntimeError(f"GitHub API returned error ({response.status_code}): {response.text[:200]}")


def get_user_repos(
    username: str,
    token: Optional[str] = None,
    max_repos: int = 200,
) -> List[Dict[str, Any]]:
    """
    Fetch public repositories for a given GitHub user (sorted by most recently updated).
    Paginates through all pages to support users with more than 100 repositories.
    """
    clean_username = validate_github_username(username)
    all_repos: List[Dict[str, Any]] = []
    page = 1
    per_page = 100

    while len(all_repos) < max_repos:
        url = f"{GITHUB_API_BASE}/users/{clean_username}/repos"
        params = {
            "per_page": per_page,
            "page": page,
            "sort": "updated",
            "direction": "desc",
            "type": "all",
        }

        try:
            response = _session.get(url, headers=_get_headers(token), params=params, timeout=15)
        except requests.RequestException as e:
            logger.error("Network error fetching repos for %s: %s", clean_username, e)
            break

        if response.status_code == 200:
            batch = response.json()
            if not batch:
                break  # No more pages
            all_repos.extend(batch)
            if len(batch) < per_page:
                break  # Last page
            page += 1
        elif response.status_code == 404:
            return []
        elif response.status_code == 403:
            raise PermissionError("GitHub API rate limit exceeded while fetching repositories.")
        else:
            logger.error("Failed to fetch repos page %d (%d): %s", page, response.status_code, response.text[:200])
            break

    return all_repos[:max_repos]


def get_repo_languages(
    owner: str,
    repo_name: str,
    token: Optional[str] = None,
) -> Dict[str, int]:
    """
    Fetch byte breakdown of programming languages for a specific repository.
    Returns empty dict on failure with a log message (does not silently swallow all errors).
    """
    try:
        clean_owner = validate_github_username(owner)
        clean_repo = validate_repo_name(repo_name)
    except ValueError as e:
        logger.warning("Invalid owner or repository name for languages fetch: %s", e)
        return {}

    url = f"{GITHUB_API_BASE}/repos/{clean_owner}/{clean_repo}/languages"
    try:
        response = _session.get(url, headers=_get_headers(token), timeout=8)
        if response.status_code == 200:
            return response.json()
        elif response.status_code == 403:
            logger.warning("Rate limit hit while fetching languages for %s/%s", clean_owner, clean_repo)
        elif response.status_code != 404:
            logger.warning("Unexpected status %d for languages of %s/%s", response.status_code, clean_owner, clean_repo)
    except requests.RequestException as e:
        logger.warning("Network error fetching languages for %s/%s: %s", clean_owner, clean_repo, e)
    return {}


def get_repo_readme_preview(
    owner: str,
    repo_name: str,
    token: Optional[str] = None,
    max_length: int = 1500,
) -> Optional[str]:
    """
    Fetch and decode the raw README content of a repository if present.
    """
    try:
        clean_owner = validate_github_username(owner)
        clean_repo = validate_repo_name(repo_name)
    except ValueError as e:
        logger.warning("Invalid owner or repository name for README fetch: %s", e)
        return None

    url = f"{GITHUB_API_BASE}/repos/{clean_owner}/{clean_repo}/readme"
    headers = _get_headers(token)
    headers["Accept"] = "application/vnd.github.v3.raw"

    try:
        response = _session.get(url, headers=headers, timeout=8)
        if response.status_code == 200:
            content = response.text
            return content[:max_length] if len(content) > max_length else content
    except requests.RequestException as e:
        logger.warning("Could not fetch README for %s/%s: %s", clean_owner, clean_repo, e)
    return None


_LOW_SIGNAL_COMMITS = {
    "update", "updates", "updated", "fix", "fixed", "wip", "initial commit",
    "first commit", "init", "test", "testing", "asdf", "misc", "cleanup",
    "minor", "changes", "commit", "save", "done", "temp", "push",
}

_SOURCE_EXTENSIONS = (
    ".py", ".js", ".ts", ".tsx", ".jsx", ".go", ".rs", ".java", ".cpp", ".cc",
    ".c", ".h", ".hpp", ".cs", ".rb", ".php", ".kt", ".swift", ".scala",
    ".html", ".css", ".scss", ".sql",
)

_README_SECTION_PATTERNS = {
    "architecture": re.compile(r"\b(architecture|design|system design|overview|how it works|pipeline|diagram)\b", re.I),
    "setup": re.compile(r"\b(install|installation|setup|getting started|quick start|prerequisites|configuration)\b", re.I),
    "usage": re.compile(r"\b(usage|examples?|api|endpoints?|commands?|running|demo)\b", re.I),
    "testing": re.compile(r"\b(testing|tests|ci/cd|benchmarks?|evaluation)\b", re.I),
    "tech_stack": re.compile(r"\b(tech stack|technologies|built with|dependencies)\b", re.I),
}


def analyze_readme_structure(readme_text: Optional[str]) -> Dict[str, Any]:
    """
    Audit a repository README's structural engineering depth (0-100) without
    requiring an LLM. Evaluates length, headings, key sections, code blocks, and diagrams.
    """
    if not readme_text or not readme_text.strip():
        return {"readme_score": 0, "word_count": 0, "heading_count": 0, "sections": []}

    words = readme_text.split()
    word_count = len(words)
    headings = re.findall(r"(?m)^#{1,6}\s+(.+)$", readme_text)
    heading_count = len(headings)

    sections = [
        name for name, pat in _README_SECTION_PATTERNS.items()
        if pat.search(readme_text)
    ]
    has_code_block = "```" in readme_text
    has_media = bool(re.search(r"!\[[^\]]*\]\([^)]+\)|<img\s", readme_text, re.I))

    score = 0
    if word_count >= 120:
        score += 25
    elif word_count >= 60:
        score += 15
    elif word_count >= 25:
        score += 8
    else:
        score += 3

    if heading_count >= 3:
        score += 15
    elif heading_count >= 2:
        score += 10
    elif heading_count >= 1:
        score += 5

    if len(sections) >= 3:
        score += 35
    elif len(sections) == 2:
        score += 25
    elif len(sections) == 1:
        score += 15

    if has_code_block:
        score += 15
    if has_media:
        score += 10

    return {
        "readme_score": min(score, 100),
        "word_count": word_count,
        "heading_count": heading_count,
        "sections": sections,
    }


def _apply_tree_paths(result: Dict[str, Any], paths: List[str]) -> None:
    """Classify repository file or directory paths into engineering signals."""
    for path in paths:
        lower_path = str(path or "").lower()
        if not lower_path:
            continue
        basename = lower_path.rsplit("/", 1)[-1]

        if re.search(
            r"(?:^|/)(?:test|tests|__tests__|spec|specs)(?:/|$)|"
            r"(?:^|/)(?:test_[^/]+|[^/]+_test\.[^/]+|[^/]+\.(?:test|spec)\.[^/]+)$",
            lower_path,
        ):
            result["has_tests"] = True
        if (
            lower_path.startswith(".github/workflows/")
            or lower_path.startswith(".circleci/")
            or basename in {".gitlab-ci.yml", "jenkinsfile", "azure-pipelines.yml", ".github"}
        ):
            if basename != ".github":
                result["has_ci"] = True
        if basename in {
            "dockerfile", "docker-compose.yml", "docker-compose.yaml",
            "vercel.json", "render.yaml", "procfile", "fly.toml", "netlify.toml",
        } or lower_path.startswith(("k8s/", "kubernetes/", "helm/")):
            result["has_container_or_deploy"] = True
        if basename in {
            "package.json", "pyproject.toml", "requirements.txt", "setup.py",
            "go.mod", "cargo.toml", "pom.xml", "build.gradle", "gemfile", "composer.json",
        }:
            result["has_dependency_manifest"] = True
        if (
            basename in {"tsconfig.json", "mypy.ini", "ruff.toml", ".ruff.toml", ".flake8", "pyrightconfig.json"}
            or basename.startswith((".eslintrc", ".prettierrc"))
        ):
            result["has_lint_or_typing"] = True
        if lower_path.endswith(_SOURCE_EXTENSIONS):
            result["source_file_count"] += 1


def inspect_repo_engineering(
    owner: str,
    repo_name: str,
    default_branch: str = "main",
    token: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Perform a budgeted deep engineering inspection of a single repository:
    1) Recursive file tree (with /contents fallback if truncated or non-200)
    2) README structural depth (up to 6000 chars)
    3) Commit history & cadence (up to 100 recent commits + exact total via Link header)
    """
    result: Dict[str, Any] = {
        "deep_inspected": False,
        "rate_limited": False,
        "has_tests": False,
        "has_ci": False,
        "has_container_or_deploy": False,
        "has_dependency_manifest": False,
        "has_lint_or_typing": False,
        "source_file_count": 0,
        "readme_score": 0,
        "readme_sections": [],
        "commit_count_sampled": 0,
        "commit_count_total": 0,
        "commit_count_is_exact": True,
        "active_days_span": 0,
        "unique_commit_days": 0,
        "meaningful_commit_ratio": 0.0,
        "is_single_commit_dump": False,
        "sample_commit_messages": [],
    }

    try:
        clean_owner = validate_github_username(owner)
        clean_repo = validate_repo_name(repo_name)
    except ValueError as e:
        logger.warning("Invalid owner or repository name for deep inspection: %s", e)
        return result

    branch = (default_branch or "main").strip() or "main"
    headers = _get_headers(token)

    # 1. File Tree Inspection (with /contents fallback on truncated or non-200/409 responses)
    tree_ok = False
    need_contents_fallback = False
    tree_url = f"{GITHUB_API_BASE}/repos/{clean_owner}/{clean_repo}/git/trees/{branch}"
    try:
        tree_resp = _session.get(tree_url, headers=headers, params={"recursive": "1"}, timeout=10)
        if tree_resp.status_code == 403:
            result["rate_limited"] = True
            return result
        if tree_resp.status_code == 200:
            tree_ok = True
            tree_data = tree_resp.json() or {}
            items = tree_data.get("tree", []) or []
            paths = [
                str(item.get("path", ""))
                for item in items
                if isinstance(item, dict) and item.get("type") in ("blob", None)
            ]
            _apply_tree_paths(result, paths)
            if tree_data.get("truncated"):
                need_contents_fallback = True
        elif tree_resp.status_code != 409:
            need_contents_fallback = True
    except requests.RequestException as e:
        logger.warning("Tree fetch failed for %s/%s: %s", clean_owner, clean_repo, e)

    if need_contents_fallback:
        contents_url = f"{GITHUB_API_BASE}/repos/{clean_owner}/{clean_repo}/contents"
        try:
            c_resp = _session.get(contents_url, headers=headers, timeout=8)
            if c_resp.status_code == 403:
                result["rate_limited"] = True
                return result
            if c_resp.status_code == 200:
                c_items = c_resp.json() or []
                if isinstance(c_items, list):
                    tree_ok = True
                    _apply_tree_paths(
                        result,
                        [str(item.get("path") or item.get("name") or "") for item in c_items if isinstance(item, dict)],
                    )
        except requests.RequestException as e:
            logger.warning("Contents fallback failed for %s/%s: %s", clean_owner, clean_repo, e)

    # 2. README Structural Audit
    readme_text = get_repo_readme_preview(clean_owner, clean_repo, token=token, max_length=6000)
    if readme_text is not None:
        readme_audit = analyze_readme_structure(readme_text)
        result["readme_score"] = readme_audit["readme_score"]
        result["readme_sections"] = readme_audit["sections"]

    def _parse_last_page(resp: Any) -> Optional[int]:
        headers_obj = getattr(resp, "headers", None)
        link_hdr = headers_obj.get("Link", "") if hasattr(headers_obj, "get") else ""
        if not isinstance(link_hdr, str) or not link_hdr:
            return None
        match = re.search(r'[?&]page=(\d+)[^>]*>;\s*rel="last"', link_hdr)
        return int(match.group(1)) if match else None

    # 3. Commit History & Cadence
    commits_ok = False
    commits_url = f"{GITHUB_API_BASE}/repos/{clean_owner}/{clean_repo}/commits"
    try:
        commits_resp = _session.get(
            commits_url,
            headers=headers,
            params={"sha": branch, "per_page": 100},
            timeout=10,
        )
        if commits_resp.status_code == 403:
            result["rate_limited"] = True
        elif commits_resp.status_code == 200:
            commits_data = commits_resp.json()
            if isinstance(commits_data, list) and commits_data:
                commits_ok = True
                messages: List[str] = []
                dates: List[datetime] = []
                meaningful_count = 0

                for entry in commits_data:
                    commit_obj = entry.get("commit", {}) if isinstance(entry, dict) else {}
                    raw_msg = str(commit_obj.get("message", "")).splitlines()[0].strip() if commit_obj.get("message") else ""
                    if raw_msg:
                        messages.append(raw_msg)
                        clean_msg = re.sub(r"[^\w\s]", "", raw_msg.lower()).strip()
                        if clean_msg not in _LOW_SIGNAL_COMMITS and len(clean_msg.split()) >= 2:
                            meaningful_count += 1

                    author_obj = commit_obj.get("author") or commit_obj.get("committer") or {}
                    date_str = author_obj.get("date")
                    if date_str:
                        try:
                            dates.append(datetime.fromisoformat(str(date_str).replace("Z", "+00:00")))
                        except ValueError:
                            pass

                result["commit_count_sampled"] = len(commits_data)
                total_commits = len(commits_data)
                is_exact_total = True

                last_page_100 = _parse_last_page(commits_resp)
                if last_page_100 is not None and last_page_100 > 1:
                    is_exact_total = False
                    total_commits = max(len(commits_data), (last_page_100 - 1) * 100)
                    try:
                        count_resp = _session.get(
                            commits_url,
                            headers=headers,
                            params={"sha": branch, "per_page": 1},
                            timeout=8,
                        )
                        if count_resp.status_code == 200:
                            exact_page = _parse_last_page(count_resp)
                            if exact_page is not None:
                                total_commits = exact_page
                                is_exact_total = True
                    except requests.RequestException:
                        pass

                result["commit_count_total"] = total_commits
                result["commit_count_is_exact"] = is_exact_total
                result["sample_commit_messages"] = messages[:5]
                if messages:
                    result["meaningful_commit_ratio"] = round(meaningful_count / len(messages), 2)
                if dates:
                    unique_days = {d.date() for d in dates}
                    result["unique_commit_days"] = len(unique_days)
                    if len(dates) >= 2:
                        result["active_days_span"] = (max(dates).date() - min(dates).date()).days
                result["is_single_commit_dump"] = (
                    total_commits <= 2 and result["source_file_count"] >= 5
                )
    except requests.RequestException as e:
        logger.warning("Commits fetch failed for %s/%s: %s", clean_owner, clean_repo, e)

    result["deep_inspected"] = bool(tree_ok or commits_ok or readme_text is not None)
    return result


def fetch_complete_github_data(
    username: str,
    token: Optional[str] = None,
    fetch_top_repo_languages: bool = True,
    max_deep_repos: int = 5,
) -> Dict[str, Any]:
    """
    Convenience orchestrator: Fetches profile, repos, aggregated language breakdown,
    budgeted deep repository engineering signals, and detailed metrics for analysis.
    """
    profile = get_user_profile(username, token=token)
    repos = get_user_repos(username, token=token)

    # Separate original vs forked repos
    original_repos = [r for r in repos if not r.get("fork", False)]
    forked_repos = [r for r in repos if r.get("fork", False)]

    # Calculate overall language statistics
    language_bytes_agg: Dict[str, int] = {}
    language_repo_counts: Dict[str, int] = {}

    # Gather languages from top repos (up to 15 original repos to respect rate limits)
    repos_to_inspect = original_repos[:15] if fetch_top_repo_languages else []
    for r in repos_to_inspect:
        repo_name = r.get("name", "")
        langs = get_repo_languages(username, repo_name, token=token)
        for lang, byte_count in langs.items():
            language_bytes_agg[lang] = language_bytes_agg.get(lang, 0) + byte_count

    # Fallback to repo primary language if byte-level API is sparse
    if not language_bytes_agg:
        for r in original_repos:
            prim_lang = r.get("language")
            if prim_lang:
                language_bytes_agg[prim_lang] = language_bytes_agg.get(prim_lang, 0) + (r.get("size", 10) * 1024)

    for r in original_repos:
        prim_lang = r.get("language")
        if prim_lang:
            language_repo_counts[prim_lang] = language_repo_counts.get(prim_lang, 0) + 1

    # Aggregate key stats
    total_stars = sum(r.get("stargazers_count", 0) for r in original_repos)
    total_forks = sum(r.get("forks_count", 0) for r in original_repos)
    total_open_issues = sum(r.get("open_issues_count", 0) for r in original_repos)
    repos_with_desc = sum(1 for r in original_repos if r.get("description") and len(r["description"].strip()) > 8)
    repos_with_license = sum(1 for r in original_repos if r.get("license"))
    repos_with_homepage = sum(1 for r in original_repos if r.get("homepage") and r["homepage"].strip().startswith("http"))
    repos_with_topics = sum(1 for r in original_repos if r.get("topics") and len(r["topics"]) > 0)

    # Sort top original repos by stars, then pushed_at / updated_at
    top_repos = sorted(
        original_repos,
        key=lambda x: (x.get("stargazers_count", 0), x.get("pushed_at", x.get("updated_at", ""))),
        reverse=True,
    )

    # Rate-budgeted deep inspection of top non-empty original repos
    # Account for API calls already spent after get_user_profile (repos list + per-repo languages)
    spent_calls = 1 + len(repos_to_inspect)
    remaining_raw = profile.get("_rate_limit_remaining") if isinstance(profile, dict) else None
    remaining: Optional[int] = None
    if remaining_raw is not None:
        try:
            remaining = max(0, int(remaining_raw) - spent_calls)
        except (TypeError, ValueError):
            remaining = None

    if max_deep_repos <= 0 or (remaining is not None and remaining < 15):
        deep_inspection_status = "skipped_rate_limit"
        deep_budget = 0
    elif remaining is not None and remaining < 30:
        deep_inspection_status = "budget_capped"
        deep_budget = min(2, max_deep_repos)
    else:
        deep_inspection_status = "complete"
        deep_budget = max_deep_repos

    deep_inspections: Dict[str, Dict[str, Any]] = {}
    if deep_budget > 0:
        deep_candidates = [r for r in top_repos if r.get("name") and r.get("size", 1) > 0][:deep_budget]
        for r in deep_candidates:
            r_name = r["name"]
            insp = inspect_repo_engineering(
                username,
                r_name,
                default_branch=r.get("default_branch") or "main",
                token=token,
            )
            if insp.get("rate_limited"):
                deep_inspection_status = "budget_capped" if deep_inspections else "skipped_rate_limit"
                break
            deep_inspections[r_name] = insp

    return {
        "profile": profile,
        "all_repos": repos,
        "original_repos": original_repos,
        "forked_repos": forked_repos,
        "top_repos": top_repos,
        "language_bytes": language_bytes_agg,
        "language_repo_counts": language_repo_counts,
        "deep_inspections": deep_inspections,
        "deep_inspection_status": deep_inspection_status,
        "stats": {
            "total_public_repos": len(repos),
            "original_repo_count": len(original_repos),
            "forked_repo_count": len(forked_repos),
            "total_stars": total_stars,
            "total_forks": total_forks,
            "total_open_issues": total_open_issues,
            "repos_with_description": repos_with_desc,
            "repos_with_license": repos_with_license,
            "repos_with_homepage": repos_with_homepage,
            "repos_with_topics": repos_with_topics,
        },
    }
