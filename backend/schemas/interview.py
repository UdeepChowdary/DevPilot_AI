"""Pydantic v2 schemas for AI Mock Interview endpoints."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class InterviewQuestionsRequest(BaseModel):
    role: str = Field(default="Backend Engineer / Systems", max_length=120)
    company_style: str = Field(
        default="FAANG / Tier-1 Big Tech (High Bar, Deep Tradeoffs)",
        max_length=160,
    )
    category_focus: str = Field(
        default="Mixed Technical & Behavioral (Standard Loop)",
        max_length=160,
    )
    resume_context: str = Field(default="", max_length=12000)
    num_questions: int = Field(default=3, ge=2, le=5)
    engine: Literal["hf", "gemini", "offline"] = "hf"


class InterviewQuestionsResponse(BaseModel):
    questions: List[Dict[str, Any]]
    engine_used: str


class InterviewEvaluateRequest(BaseModel):
    question_obj: Dict[str, Any]
    candidate_answer: str = Field(..., min_length=1, max_length=15000)
    role: str = Field(default="Backend Engineer / Systems", max_length=120)
    company_style: str = Field(default="FAANG / Tier-1 Tech", max_length=160)
    engine: Literal["hf", "gemini", "offline"] = "hf"
    include_follow_up: bool = True


class InterviewEvaluateResponse(BaseModel):
    evaluation: Dict[str, Any]
    follow_up: Optional[Dict[str, str]] = None


class InterviewSummarizeRequest(BaseModel):
    evaluations: List[Dict[str, Any]] = Field(..., min_length=1)
    role: str = Field(default="Backend Engineer / Systems", max_length=120)
    company_style: str = Field(default="FAANG / Tier-1 Tech", max_length=160)


class InterviewExportPdfRequest(BaseModel):
    session: Dict[str, Any]
