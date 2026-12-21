"""Pydantic v2 schemas for GitHub Profile Analyzer endpoints."""

from __future__ import annotations

from typing import Any, Dict, Literal
from pydantic import BaseModel, Field


class GitHubAnalyzeRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=100)
    max_deep_repos: int = Field(default=5, ge=0, le=10)


class GitHubAnalyzeResponse(BaseModel):
    data: Dict[str, Any]
    audit: Dict[str, Any]
    markdown_report: str


class GitHubCritiqueRequest(BaseModel):
    profile_data: Dict[str, Any]
    audit_data: Dict[str, Any]
    engine: Literal["hf", "gemini"] = "hf"


class GitHubExportPdfRequest(BaseModel):
    gh_data: Dict[str, Any]
    audit: Dict[str, Any]
