"""GitHub Profile Analyzer API endpoints wrapping utils/github_fetcher, github_scorer, github_ai_reviewer."""

from __future__ import annotations

from typing import Any, Dict, Optional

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


@router.post("/analyze", response_model=GitHubAnalyzeResponse)
def analyze_github(
    body: GitHubAnalyzeRequest,
    github_token: Optional[str] = Depends(get_github_token),
) -> GitHubAnalyzeResponse:
    """Fetch public GitHub telemetry, inspect top repos deeply, and compute portfolio audit."""
    try:
        clean_user = validate_github_username(body.username)
        gh_data = fetch_complete_github_data(
            username=clean_user,
            token=github_token,
            max_deep_repos=body.max_deep_repos,
        )
        audit = audit_github_profile(gh_data)
        md_report = generate_markdown_report(gh_data, audit)
        return GitHubAnalyzeResponse(data=gh_data, audit=audit, markdown_report=md_report)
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
