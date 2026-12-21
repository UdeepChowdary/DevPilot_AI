"""Pydantic v2 schemas for Resume Analyzer endpoints."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class EnhanceBulletsRequest(BaseModel):
    bullets: List[str] = Field(..., min_length=1, max_length=50)
    mode: Literal["rule_based", "gemini", "t5"] = "rule_based"
    max_bullets: int = Field(default=20, ge=1, le=50)


class EnhanceBulletsResponse(BaseModel):
    bullets: List[Dict[str, Any]]
    mode_used: str


class ResumeAnalyzeResponse(BaseModel):
    filename: str
    resume_text: str
    word_count: int
    sections: Dict[str, str]
    ats: Dict[str, Any]
    keywords: Dict[str, Any]
    enhanced_bullets: List[Dict[str, Any]]
    engine_used: str
    jd_provided: bool
