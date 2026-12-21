"""AI Mock Interview API endpoints wrapping utils/interview_coach & utils/gemini_client."""

from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status

from backend.deps import get_gemini_api_key
from backend.schemas.interview import (
    InterviewEvaluateRequest,
    InterviewEvaluateResponse,
    InterviewExportPdfRequest,
    InterviewQuestionsRequest,
    InterviewQuestionsResponse,
    InterviewSummarizeRequest,
)
from utils.gemini_client import transcribe_audio
from utils.interview_coach import (
    evaluate_candidate_answer,
    generate_follow_up_question,
    generate_interview_questions,
    summarize_interview_session,
)
from utils.pdf_generator import generate_interview_pdf

router = APIRouter(prefix="/interview", tags=["AI Mock Interview"])

MAX_AUDIO_BYTES = 4 * 1024 * 1024  # Safe under Vercel's 4.5 MB request body limit


@router.post("/questions", response_model=InterviewQuestionsResponse)
def create_interview_questions(
    body: InterviewQuestionsRequest,
    gemini_api_key: Optional[str] = Depends(get_gemini_api_key),
) -> InterviewQuestionsResponse:
    """Generate tailored interview questions honoring role, style, focus, and count."""
    engine = body.engine
    if engine == "gemini" and not gemini_api_key:
        engine = "hf"
    questions = generate_interview_questions(
        role=body.role,
        company_style=body.company_style,
        category_focus=body.category_focus,
        resume_context=body.resume_context,
        num_questions=body.num_questions,
        api_key=gemini_api_key,
        engine=engine,
    )
    return InterviewQuestionsResponse(questions=questions, engine_used=engine)


@router.post("/transcribe")
async def transcribe_interview_audio(
    audio: UploadFile = File(...),
    gemini_api_key: Optional[str] = Depends(get_gemini_api_key),
) -> Dict[str, str]:
    """Transcribe webm/opus (or wav/mp3/mp4) interview audio using BYOK Gemini 2.0 Flash."""
    if not gemini_api_key:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="X-Gemini-Api-Key header is required for audio transcription.",
        )

    audio_bytes = await audio.read(MAX_AUDIO_BYTES + 1)
    if not audio_bytes:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded audio file is empty.")
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Audio file exceeds the 4 MB limit.",
        )

    try:
        transcript = transcribe_audio(
            audio_bytes=audio_bytes,
            mime_type=audio.content_type or "audio/webm",
            api_key=gemini_api_key,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    if not transcript:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Audio transcription returned an empty response.",
        )
    return {"transcript": transcript}


@router.post("/evaluate", response_model=InterviewEvaluateResponse)
def evaluate_answer(
    body: InterviewEvaluateRequest,
    gemini_api_key: Optional[str] = Depends(get_gemini_api_key),
) -> InterviewEvaluateResponse:
    """Grade a candidate answer across 4 dimensions and optionally return a follow-up probe."""
    engine = body.engine
    if engine == "gemini" and not gemini_api_key:
        engine = "hf"

    evaluation = evaluate_candidate_answer(
        question_obj=body.question_obj,
        candidate_answer=body.candidate_answer,
        role=body.role,
        company_style=body.company_style,
        api_key=gemini_api_key,
        engine=engine,
    )
    follow_up = None
    if body.include_follow_up:
        follow_up = generate_follow_up_question(
            question_obj=body.question_obj,
            candidate_answer=body.candidate_answer,
            evaluation=evaluation,
            api_key=gemini_api_key,
            engine=engine,
        )
    return InterviewEvaluateResponse(evaluation=evaluation, follow_up=follow_up)


@router.post("/summarize")
def summarize_session(body: InterviewSummarizeRequest) -> Dict[str, Any]:
    """Aggregate individual question evaluations into a final session scorecard."""
    return summarize_interview_session(
        evaluations=body.evaluations,
        role=body.role,
        company_style=body.company_style,
    )


@router.post("/export/pdf")
def export_interview_pdf(body: InterviewExportPdfRequest) -> Response:
    """Generate and stream a styled Mock Interview Audit PDF report."""
    pdf_bytes = generate_interview_pdf(body.session)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="DevPilot_Interview_Audit.pdf"'},
    )
