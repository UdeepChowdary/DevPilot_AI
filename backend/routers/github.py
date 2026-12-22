"""GitHub Profile Analyzer API endpoints wrapping utils/github_fetcher, github_scorer, github_ai_reviewer."""

from __future__ import annotations

import threading
import time
from typing import Any, Dict, Optional, Tuple

from fastapi import APIRouter, Depends, HTTPException, Response, status

from backend.deps import get_gemini_api_key, get_github_token
from backend.schemas.github import (
    GitHubAnalyzeRequest,
    GitHubAnalyzeResponse,
    GitHubCritiqueRequest,
    GitHubExportPdfRequest,
)
from utils.github_ai_reviewer import generate_ai_critique
from utils.github_fetcher import fetch_complete_github_data, validate_github_username
from utils.github_scorer import audit_github_profile, generate_markdown_report
from utils.pdf_generator import generate_github_pdf

router = APIRouter(prefix="/github", tags=["GitHub Profile Analyzer"])

# Short-lived cache for unauthenticated public GitHub scans so shared server quota isn't exhausted.
_GH_CACHE_TTL_SECONDS = 600.0  # 10 minutes
_GH_CACHE_MAX_ENTRIES = 128
_GH_CACHE_LOCK = threading.Lock()
_GH_CACHE: Dict[Tuple[str, int], Tuple[float, GitHubAnalyzeResponse]] = {}


def _get_cached_github(key: Tuple[str, int]) -> Optional[GitHubAnalyzeResponse]:
    now = time.monotonic()
    with _GH_CACHE_LOCK:
        entry = _GH_CACHE.get(key)
        if not entry:
            return None
        expires_at, payload = entry
        if now >= expires_at:
            del _GH_CACHE[key]
            return None
        return payload


def _set_cached_github(key: Tuple[str, int], payload: GitHubAnalyzeResponse) -> None:
    now = time.monotonic()
    with _GH_CACHE_LOCK:
        if len(_GH_CACHE) >= _GH_CACHE_MAX_ENTRIES:
            expired = [k for k, (exp, _) in _GH_CACHE.items() if now >= exp]
            for k in expired:
                del _GH_CACHE[k]
            if len(_GH_CACHE) >= _GH_CACHE_MAX_ENTRIES:
                oldest_key = min(_GH_CACHE.items(), key=lambda item: item[1][0])[0]
                del _GH_CACHE[oldest_key]
        _GH_CACHE[key] = (now + _GH_CACHE_TTL_SECONDS, payload)


@router.post("/analyze", response_model=GitHubAnalyzeResponse)
def analyze_github(
    body: GitHubAnalyzeRequest,
    github_token: Optional[str] = Depends(get_github_token),
) -> GitHubAnalyzeResponse:
    """Fetch public GitHub telemetry, inspect top repos deeply, and compute portfolio audit."""
    try:
        clean_user = validate_github_username(body.username)
        cache_key = (clean_user.lower(), body.max_deep_repos)
        if not github_token:
            cached = _get_cached_github(cache_key)
            if cached is not None:
                return cached

        gh_data = fetch_complete_github_data(
            username=clean_user,
            token=github_token,
            max_deep_repos=body.max_deep_repos,
        )
        audit = audit_github_profile(gh_data)
        md_report = generate_markdown_report(gh_data, audit)
        result = GitHubAnalyzeResponse(data=gh_data, audit=audit, markdown_report=md_report)
        if not github_token:
            _set_cached_github(cache_key, result)
        return result
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc))
    except LookupError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=f"GitHub fetch failed: {exc}")


@router.post("/critique")
def critique_github(
    body: GitHubCritiqueRequest,
    gemini_api_key: Optional[str] = Depends(get_gemini_api_key),
) -> Dict[str, Any]:
    """Generate a grounded AI recruiter critique using real per-repo languages & deep signals."""
    return generate_ai_critique(
        profile_data=body.profile_data,
        audit_data=body.audit_data,
        api_key=gemini_api_key,
        engine=body.engine,
    )


@router.post("/export/pdf")
def export_github_pdf(body: GitHubExportPdfRequest) -> Response:
    """Generate and stream a styled GitHub Portfolio Audit PDF report."""
    pdf_bytes = generate_github_pdf(body.gh_data, body.audit)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="DevPilot_GitHub_Audit.pdf"'},
    )
