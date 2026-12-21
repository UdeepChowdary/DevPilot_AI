"""Resume Analyzer API endpoints wrapping utils/resume_parser, ats_scorer, keyword_extractor, bullet_enhancer."""

from __future__ import annotations

import os
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status

from backend.deps import get_gemini_api_key
from backend.schemas.resume import (
    EnhanceBulletsRequest,
    EnhanceBulletsResponse,
    ResumeAnalyzeResponse,
)
from utils.ats_scorer import score_resume
from utils.bullet_enhancer import enhance_bullets
from utils.hf_models import is_hf_available
from utils.keyword_extractor import compare_keywords, extract_keywords
from utils.pdf_generator import generate_resume_pdf
from utils.resume_parser import (
    MAX_RESUME_SIZE,
    detect_sections,
    extract_bullet_points,
    extract_text_from_docx,
    extract_text_from_pdf,
    extract_text_from_txt,
)

router = APIRouter(prefix="/resume", tags=["Resume Analyzer"])


def _effective_max_upload_bytes() -> int:
    env_mb = os.getenv("MAX_UPLOAD_MB")
    if env_mb:
        try:
            return max(1, int(env_mb)) * 1024 * 1024
        except ValueError:
            pass
    if os.getenv("VERCEL"):
        return 4 * 1024 * 1024  # Stay under Vercel 4.5 MB request body limit
    return MAX_RESUME_SIZE


def _parse_uploaded_bytes(filename: str, file_bytes: bytes) -> str:
    lower_name = (filename or "").lower()
    if lower_name.endswith(".pdf"):
        return extract_text_from_pdf(file_bytes)
    if lower_name.endswith(".docx"):
        return extract_text_from_docx(file_bytes)
    if lower_name.endswith(".txt"):
        return extract_text_from_txt(file_bytes)
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=f"Unsupported file type '{filename}'. Upload a .pdf, .docx, or .txt file.",
    )


@router.post("/analyze", response_model=ResumeAnalyzeResponse)
async def analyze_resume(
    file: UploadFile = File(...),
    jd_text: Optional[str] = Form(default=None),
    enhancement_mode: str = Form(default="rule_based"),
    max_bullets: int = Form(default=20),
    gemini_api_key: Optional[str] = Depends(get_gemini_api_key),
) -> ResumeAnalyzeResponse:
    """Parse an uploaded resume, run ATS & skill evidence analysis, and rewrite bullets."""
    max_bytes = _effective_max_upload_bytes()
    file_bytes = await file.read(max_bytes + 1)
    if not file_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(file_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the maximum upload size of {max_bytes // (1024 * 1024)} MB.",
        )

    filename = file.filename or "resume.txt"
    try:
        resume_text = _parse_uploaded_bytes(filename, file_bytes)
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except ImportError as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc))

    if not resume_text or not resume_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not extract selectable text from the uploaded document.",
        )

    clean_jd = (jd_text or "").strip() or None
    sections = detect_sections(resume_text)
    ats = score_resume(resume_text, clean_jd, sections)

    if clean_jd:
        keywords = compare_keywords(resume_text, clean_jd)
    else:
        extracted = extract_keywords(resume_text, max_keywords=35)
        keywords = {
            "matched": extracted,
            "missing": [],
            "match_rate": None,
            "resume_keywords": extracted,
            "jd_keywords": [],
        }

    mode = enhancement_mode if enhancement_mode in {"rule_based", "gemini", "t5"} else "rule_based"
    if mode == "t5" and not is_hf_available():
        mode = "rule_based"
    if mode == "gemini" and not gemini_api_key:
        mode = "rule_based"

    bullets = extract_bullet_points(resume_text)
    clamped_max = max(1, min(int(max_bullets or 20), 50))
    enhanced = enhance_bullets(
        bullets=bullets,
        mode=mode,
        max_bullets=clamped_max,
        api_key=gemini_api_key,
    ) if bullets else []

    return ResumeAnalyzeResponse(
        filename=filename,
        resume_text=resume_text,
        word_count=len(resume_text.split()),
        sections=sections,
        ats=ats,
        keywords=keywords,
        enhanced_bullets=enhanced,
        engine_used=mode,
        jd_provided=bool(clean_jd),
    )


@router.post("/enhance-bullets", response_model=EnhanceBulletsResponse)
def enhance_resume_bullets(
    body: EnhanceBulletsRequest,
    gemini_api_key: Optional[str] = Depends(get_gemini_api_key),
) -> EnhanceBulletsResponse:
    """Rewrite a list of resume bullet points using rule_based, gemini, or optional t5."""
    mode = body.mode
    if mode == "t5" and not is_hf_available():
        mode = "rule_based"
    if mode == "gemini" and not gemini_api_key:
        mode = "rule_based"

    results = enhance_bullets(
        bullets=body.bullets,
        mode=mode,
        max_bullets=body.max_bullets,
        api_key=gemini_api_key,
    )
    return EnhanceBulletsResponse(bullets=results, mode_used=mode)


@router.post("/export/pdf")
def export_resume_pdf(results: Dict[str, Any]) -> Response:
    """Generate and stream a styled Resume Analyzer PDF report."""
    if "ats" not in results:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing required 'ats' payload for PDF export.",
        )
    normalized = dict(results)
    if "kw" not in normalized:
        normalized["kw"] = normalized.get("keywords") or {}
    if "bullets" not in normalized:
        normalized["bullets"] = normalized.get("enhanced_bullets") or []
    pdf_bytes = generate_resume_pdf(normalized)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="DevPilot_Resume_Audit.pdf"'},
    )
