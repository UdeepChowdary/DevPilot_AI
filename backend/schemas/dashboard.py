"""Pydantic v2 schemas for Placement Readiness Dashboard endpoints."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class ReadinessRequest(BaseModel):
    resume_score: Optional[float] = Field(default=None, ge=0, le=100)
    github_score: Optional[float] = Field(default=None, ge=0, le=100)
    interview_score: Optional[float] = Field(default=None, ge=0, le=100)
    leetcode_score: Optional[float] = Field(default=None, ge=0, le=100)
    custom_weights: Optional[Dict[str, float]] = None
    target_tier: str = "Tier-1 (FAANG / Quant / HFT / Top Unicorn)"


class StrategyRequest(BaseModel):
    placement_data: Dict[str, Any]
    engine: Literal["hf", "gemini"] = "hf"


class MilestonesProgressRequest(BaseModel):
    milestones: List[Dict[str, Any]]


class PipelineApplicationsRequest(BaseModel):
    applications: List[Dict[str, Any]]


class PipelineImportJsonRequest(BaseModel):
    raw_json: str = Field(..., min_length=2, max_length=500000)


class DossierExportPdfRequest(BaseModel):
    candidate_name: str = Field(default="Candidate", max_length=120)
    readiness: Dict[str, Any]
    milestones_progress: Dict[str, Any]
    pipeline_analytics: Dict[str, Any]
    applications: List[Dict[str, Any]]
