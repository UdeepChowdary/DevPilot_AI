"""
DevPilot AI v4.0.0 — FastAPI application entrypoint.
Run locally from repo root:
    uvicorn backend.main:app --reload --port 8000
"""

from __future__ import annotations

import logging
import os
import threading
import time
from collections import defaultdict, deque

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from backend import __version__
from backend.routers import dashboard, github, interview, leetcode, resume, system

logger = logging.getLogger(__name__)

# Lightweight in-memory sliding-window rate limiter (per client IP).
_RATE_WINDOW_SECONDS = 60.0
_RATE_LIMIT_GENERAL = int(os.getenv("RATE_LIMIT_PER_MIN", "120"))
_RATE_LIMIT_HEAVY = int(os.getenv("RATE_LIMIT_HEAVY_PER_MIN", "30"))
_RATE_LOCK = threading.Lock()
_REQUEST_LOG: dict[str, deque[float]] = defaultdict(deque)
_HEAVY_PREFIXES = (
    "/api/v1/resume/analyze",
    "/api/v1/resume/rewrite",
    "/api/v1/github/analyze",
    "/api/v1/github/critique",
    "/api/v1/interview/",
    "/api/v1/leetcode/analyze",
)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _is_rate_limited(bucket: str, limit: int) -> bool:
    if limit <= 0:
        return False
    now = time.monotonic()
    cutoff = now - _RATE_WINDOW_SECONDS
    with _RATE_LOCK:
        # Opportunistically bound dictionary growth.
        if len(_REQUEST_LOG) > 5000:
            stale = [k for k, dq in _REQUEST_LOG.items() if not dq or dq[-1] < cutoff]
            for k in stale:
                del _REQUEST_LOG[k]
        dq = _REQUEST_LOG[bucket]
        while dq and dq[0] < cutoff:
            dq.popleft()
        if len(dq) >= limit:
            return True
        dq.append(now)
    return False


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

class SecurityAndRateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        if request.method != "OPTIONS" and path.startswith("/api/v1/") and path != "/api/v1/health":
            ip = _client_ip(request)
            is_heavy = any(path.startswith(prefix) for prefix in _HEAVY_PREFIXES)
            bucket = f"{ip}:heavy" if is_heavy else f"{ip}:general"
            limit = _RATE_LIMIT_HEAVY if is_heavy else _RATE_LIMIT_GENERAL
            if _is_rate_limited(bucket, limit):
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many requests. Please wait a minute and try again."},
                    headers={
                        "Retry-After": "60",
                        "X-Content-Type-Options": "nosniff",
                        "Referrer-Policy": "strict-origin-when-cross-origin",
                        "Cache-Control": "no-store",
                    },
                )

        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        if path.startswith("/api/v1/") and path != "/api/v1/health":
            response.headers.setdefault("Cache-Control", "no-store")
        return response


# Register inner middleware first so CORSMiddleware wraps outside it (including 429 responses).
app.add_middleware(SecurityAndRateLimitMiddleware)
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
