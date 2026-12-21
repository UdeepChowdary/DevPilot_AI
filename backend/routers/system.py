"""System health and authenticated Firestore user-state sync endpoints."""

from __future__ import annotations

from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status

from backend import __version__
from backend.deps import verify_firebase_token
from utils.firebase_client import is_firestore_configured
from utils.firebase_db import load_all_user_data, save_module_data
from utils.hf_models import is_hf_available

router = APIRouter(tags=["System & User State"])

ALLOWED_MODULES = {"resume", "github", "interview", "leetcode", "placement"}


@router.get("/health")
def health_check() -> Dict[str, Any]:
    """Return service status, version, ML runtime mode, and Firebase availability."""
    return {
        "status": "ok",
        "version": __version__,
        "ml_mode": "local-ml" if is_hf_available() else "lean",
        "firebase_configured": is_firestore_configured(),
    }


@router.get("/user/state")
def get_user_state(
    user: Dict[str, Any] = Depends(verify_firebase_token),
) -> Dict[str, Any]:
    """Load all persisted module states from Firestore for the verified user."""
    uid = user["uid"]
    modules = load_all_user_data(uid)
    return {"uid": uid, "modules": modules}


@router.put("/user/state/{module}")
def put_user_state(
    module: str,
    payload: Dict[str, Any],
    user: Dict[str, Any] = Depends(verify_firebase_token),
) -> Dict[str, Any]:
    """Persist a single module's state to Firestore for the verified user."""
    clean_module = module.strip().lower()
    if clean_module not in ALLOWED_MODULES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown module '{module}'. Allowed: {sorted(ALLOWED_MODULES)}",
        )
    if not is_firestore_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firestore is not configured on this server.",
        )

    uid = user["uid"]
    ok = save_module_data(uid, clean_module, payload)
    if not ok:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to persist module '{clean_module}' to Firestore.",
        )
    return {"saved": True, "uid": uid, "module": clean_module}
