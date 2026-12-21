"""Pydantic v2 schemas for LeetCode Coach endpoints."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class LeetCodeAnalyzeRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=100)
    track: str = Field(default="FAANG / Big Tech 75", max_length=120)


class LeetCodeManualRequest(BaseModel):
    easy: int = Field(..., ge=0, le=2000)
    medium: int = Field(..., ge=0, le=3000)
    hard: int = Field(..., ge=0, le=1000)
    track: str = Field(default="FAANG / Big Tech 75", max_length=120)


class LeetCodeAnalyzeResponse(BaseModel):
    stats: Dict[str, Any]
    audit: Dict[str, Any]
    roadmap: List[Dict[str, Any]]


class LeetCodeComplexityRequest(BaseModel):
    code_snippet: str = Field(..., max_length=30000)
    engine: Literal["offline", "hf", "gemini"] = "offline"


class LeetCodeExportPdfRequest(BaseModel):
    stats: Dict[str, Any]
    audit: Dict[str, Any]
    roadmap: Optional[List[Dict[str, Any]]] = None
