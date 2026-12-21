"""Vercel Python serverless entrypoint wrapper (use when deploying FastAPI as a standalone Vercel project)."""

from backend.main import app  # noqa: F401
