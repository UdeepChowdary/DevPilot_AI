"""LeetCode Coach API endpoints wrapping utils/leetcode_coach."""

from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Response, status

from backend.deps import get_gemini_api_key
from backend.schemas.leetcode import (
    LeetCodeAnalyzeRequest,
    LeetCodeAnalyzeResponse,
    LeetCodeComplexityRequest,
    LeetCodeExportPdfRequest,
    LeetCodeManualRequest,
)
from utils.leetcode_coach import (
    analyze_code_complexity,
    audit_algorithmic_readiness,
    fetch_leetcode_stats,
    generate_practice_roadmap,
    validate_leetcode_username,
)
from utils.pdf_generator import generate_leetcode_pdf

router = APIRouter(prefix="/leetcode", tags=["LeetCode Coach"])


@router.post("/analyze", response_model=LeetCodeAnalyzeResponse)
def analyze_leetcode(body: LeetCodeAnalyzeRequest) -> LeetCodeAnalyzeResponse:
    """Fetch public LeetCode GraphQL stats, audit 8 pillars & sub-patterns, and build roadmap."""
    try:
        clean_user = validate_leetcode_username(body.username)
        stats = fetch_leetcode_stats(clean_user)
        audit = audit_algorithmic_readiness(stats)
        roadmap = generate_practice_roadmap(stats, track=body.track)
        return LeetCodeAnalyzeResponse(stats=stats, audit=audit, roadmap=roadmap)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=f"LeetCode fetch failed: {exc}")


@router.post("/manual", response_model=LeetCodeAnalyzeResponse)
def analyze_leetcode_manual(body: LeetCodeManualRequest) -> LeetCodeAnalyzeResponse:
    """Score self-reported LeetCode counts honestly without fabricating global ranking."""
    total = body.easy + body.medium + body.hard
    stats: Dict[str, Any] = {
        "username": "Candidate (Self-Reported)",
        "ranking": 0,
        "is_self_reported": True,
        "reputation": 0,
        "total_solved": total,
        "easy_solved": body.easy,
        "medium_solved": body.medium,
        "hard_solved": body.hard,
        "pillar_counts": {
            "Arrays & Hashing": round(total * 0.32),
            "Two Pointers & Sliding Window": round(total * 0.18),
            "Binary Search & Divide/Conquer": round(total * 0.12),
            "Trees & Binary Search Trees": round(total * 0.14),
            "Graphs, BFS & DFS": round(total * 0.10),
            "Dynamic Programming & Recursion": round(total * 0.08),
            "Heaps & Priority Queues": round(total * 0.03),
            "Backtracking & Greedy": round(total * 0.03),
        },
    }
    audit = audit_algorithmic_readiness(stats)
    roadmap = generate_practice_roadmap(stats, track=body.track)
    return LeetCodeAnalyzeResponse(stats=stats, audit=audit, roadmap=roadmap)


@router.post("/complexity")
def analyze_complexity(
    body: LeetCodeComplexityRequest,
    gemini_api_key: Optional[str] = Depends(get_gemini_api_key),
) -> Dict[str, Any]:
    """Run Python AST / heuristic / Gemini Time & Space complexity and anti-pattern analysis."""
    engine = body.engine
    if engine == "gemini" and not gemini_api_key:
        engine = "offline"
    return analyze_code_complexity(
        code_snippet=body.code_snippet,
        api_key=gemini_api_key,
        engine=engine,
    )


@router.post("/export/pdf")
def export_leetcode_pdf(body: LeetCodeExportPdfRequest) -> Response:
    """Generate and stream a styled LeetCode Readiness PDF report."""
    pdf_bytes = generate_leetcode_pdf(body.stats, body.audit, body.roadmap)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="DevPilot_LeetCode_Audit.pdf"'},
    )
