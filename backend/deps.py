"""FastAPI dependencies for Firebase ID token auth and optional BYOK headers."""

from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from fastapi import Depends, Header, HTTPException, status

from utils.firebase_client import ensure_firebase_app

logger = logging.getLogger(__name__)


def _extract_bearer_token(authorization: Optional[str]) -> Optional[str]:
    if not authorization:
        return None
    parts = authorization.strip().split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    token = parts[1].strip()
    return token or None


def verify_firebase_token(
    authorization: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    """
    Strictly verify a Firebase ID token from Authorization: Bearer <token>.
    Returns decoded claims dict containing at least 'uid'.
    """
    token = _extract_bearer_token(authorization)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization Bearer token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not ensure_firebase_app():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firebase Admin SDK is not configured on this server.",
        )

    try:
        from firebase_admin import auth as fb_auth

        decoded = fb_auth.verify_id_token(token)
        if not decoded or not decoded.get("uid"):
            raise ValueError("Token missing uid claim.")
        return decoded
    except Exception as exc:
        logger.warning("Firebase token verification failed: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Firebase ID token.",
            headers={"WWW-Authenticate": "Bearer"},
        )


def optional_firebase_user(
    authorization: Optional[str] = Header(default=None),
) -> Optional[Dict[str, Any]]:
    """Return decoded Firebase user claims if a valid Bearer token is sent, else None."""
    if not _extract_bearer_token(authorization):
        return None
    try:
        return verify_firebase_token(authorization)
    except HTTPException:
        return None


def get_gemini_api_key(
    x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
) -> Optional[str]:
    """Read optional per-request BYOK Gemini API key without logging or persisting it."""
    if not x_gemini_api_key:
        return None
    cleaned = x_gemini_api_key.strip()
    return cleaned or None


def get_github_token(
    x_github_token: Optional[str] = Header(default=None, alias="X-GitHub-Token"),
) -> Optional[str]:
    """Read optional per-request GitHub PAT header without logging or persisting it."""
    if not x_github_token:
        return None
    cleaned = x_github_token.strip()
    return cleaned or None
