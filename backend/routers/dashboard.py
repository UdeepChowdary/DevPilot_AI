"""Placement Readiness Dashboard API endpoints wrapping utils/placement_tracker."""

from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Response, status

from backend.deps import get_gemini_api_key
from backend.schemas.dashboard import (
    DossierExportPdfRequest,
    MilestonesProgressRequest,
    PipelineApplicationsRequest,
    PipelineImportJsonRequest,
    ReadinessRequest,
    StrategyRequest,
)
from utils.pdf_generator import generate_placement_dossier_pdf
from utils.placement_tracker import (
    COMPANY_TIERS,
    DEFAULT_MILESTONES,
    PIPELINE_STAGES,
    STAGE_COLORS,
    calculate_milestone_progress,
    calculate_pipeline_analytics,
    calculate_placement_readiness,
    export_pipeline_csv,
    generate_placement_strategy,
    get_sample_pipeline,
    import_pipeline_json,
)

router = APIRouter(prefix="/dashboard", tags=["Placement Readiness Dashboard"])


@router.get("/defaults")
def get_dashboard_defaults() -> Dict[str, Any]:
    """Return static tier benchmarks, milestone templates, pipeline stages, and opt-in sample."""
    return {
        "milestones": DEFAULT_MILESTONES,
        "company_tiers": COMPANY_TIERS,
        "pipeline_stages": PIPELINE_STAGES,
        "stage_colors": STAGE_COLORS,
        "sample_pipeline": get_sample_pipeline(),
    }


@router.post("/readiness")
def compute_readiness(body: ReadinessRequest) -> Dict[str, Any]:
    """Compute unified 4-pillar Engineering Readiness Score (ERS) and diagnostics."""
    return calculate_placement_readiness(
        resume_score=body.resume_score,
        github_score=body.github_score,
        interview_score=body.interview_score,
        leetcode_score=body.leetcode_score,
        custom_weights=body.custom_weights,
        target_tier=body.target_tier,
    )


@router.post("/strategy")
def compute_strategy(
    body: StrategyRequest,
    gemini_api_key: Optional[str] = Depends(get_gemini_api_key),
) -> Dict[str, Any]:
    """Generate a data-grounded 4-week sprint strategy from live pillar telemetry."""
    engine = body.engine
    if engine == "gemini" and not gemini_api_key:
        engine = "hf"
    return generate_placement_strategy(
        placement_data=body.placement_data,
        engine=engine,
        api_key=gemini_api_key,
    )


@router.post("/milestones/progress")
def compute_milestones_progress(body: MilestonesProgressRequest) -> Dict[str, Any]:
    """Calculate overall and per-category milestone completion percentages."""
    return calculate_milestone_progress(body.milestones)


@router.post("/pipeline/analytics")
def compute_pipeline_analytics(body: PipelineApplicationsRequest) -> Dict[str, Any]:
    """Calculate funnel totals, interview rate, offer rate, and stage counts."""
    return calculate_pipeline_analytics(body.applications)


@router.post("/pipeline/import-json")
def import_pipeline(body: PipelineImportJsonRequest) -> Dict[str, Any]:
    """Validate and parse imported application pipeline JSON."""
    try:
        apps = import_pipeline_json(body.raw_json)
        return {"applications": apps, "count": len(apps)}
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.post("/pipeline/export-csv")
def export_pipeline_as_csv(body: PipelineApplicationsRequest) -> Response:
    """Export application pipeline rows as a downloadable CSV stream."""
    csv_text = export_pipeline_csv(body.applications)
    return Response(
        content=csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="placement_applications.csv"'},
    )


@router.post("/export/pdf")
def export_dossier_pdf(body: DossierExportPdfRequest) -> Response:
    """Generate and stream the Executive Placement Dossier PDF report."""
    pdf_bytes = generate_placement_dossier_pdf(
        candidate_name=body.candidate_name,
        readiness=body.readiness,
        milestones_progress=body.milestones_progress,
        pipeline_analytics=body.pipeline_analytics,
        applications=body.applications,
    )
    safe_name = "".join(ch if ch.isalnum() or ch in ("_", "-") else "_" for ch in body.candidate_name).strip("_") or "Candidate"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}_Placement_Dossier.pdf"'},
    )
