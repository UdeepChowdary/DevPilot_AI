"""
DevPilot AI v4.0.0 — FastAPI application entrypoint.
Run locally from repo root:
    uvicorn backend.main:app --reload --port 8000
"""

from __future__ import annotations

import logging
import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend import __version__
from backend.routers import dashboard, github, interview, leetcode, resume, system

logger = logging.getLogger(__name__)


def _allowed_origins() -> list[str]:
    raw = os.getenv("ALLOWED_ORIGINS", "")
    if raw.strip():
        return [o.strip() for o in raw.split(",") if o.strip()]
    return [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]


app = FastAPI(
    title="DevPilot AI API",
    description="Stateless FastAPI backend wrapping DevPilot AI's pure-Python career telemetry engines.",
    version=__version__,
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*", "Authorization", "X-Gemini-Api-Key", "X-GitHub-Token"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error."},
    )


app.include_router(system.router, prefix="/api/v1")
app.include_router(resume.router, prefix="/api/v1")
app.include_router(github.router, prefix="/api/v1")
app.include_router(interview.router, prefix="/api/v1")
app.include_router(leetcode.router, prefix="/api/v1")
app.include_router(dashboard.router, prefix="/api/v1")
