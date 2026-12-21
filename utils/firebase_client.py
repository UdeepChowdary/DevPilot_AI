"""
🔥 Firebase Client Initialization & Config Manager — DevPilot AI
Initializes firebase-admin and manages Firebase configuration across
environment variables, Streamlit secrets, and local service account keys.
Provides graceful fallbacks for 100% offline guest mode when Firebase is not configured.
"""

import os
import json
import base64
import logging
import threading
from typing import Optional, Any, Dict
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

_FIREBASE_APP_LOCK = threading.Lock()
_FIREBASE_INITIALIZED = False
_FIRESTORE_CLIENT: Optional[Any] = None


def get_config_val(key: str, default: str = "") -> str:
    """
    Retrieve a configuration value by priority:
    1. Streamlit secrets (st.secrets)
    2. Environment variables (os.environ)
    3. Provided default value
    """
    val = ""
    try:
        import streamlit as st
        if hasattr(st, "secrets") and key in st.secrets:
            val = str(st.secrets[key]).strip()
    except Exception:
        pass

    if not val:
        val = os.getenv(key, "").strip()

    return val or default


def get_firebase_web_api_key() -> str:
    """Return the Firebase Web API Key for Authentication REST endpoints."""
    return get_config_val("FIREBASE_WEB_API_KEY")


def get_firebase_project_id() -> str:
    """Return the Firebase Project ID."""
    return get_config_val("FIREBASE_PROJECT_ID")


def is_firebase_auth_configured() -> bool:
    """Returns True if the Firebase Web API Key is present."""
    return bool(get_firebase_web_api_key())


def _parse_service_account_json(raw_val: str) -> Optional[Dict[str, Any]]:
    """Parse FIREBASE_SERVICE_ACCOUNT_JSON from raw JSON or base64-encoded JSON."""
    cleaned = (raw_val or "").strip()
    if not cleaned:
        return None
    for candidate in (cleaned,):
        try:
            data = json.loads(candidate)
            if isinstance(data, dict) and data.get("private_key") and data.get("client_email"):
                data["private_key"] = str(data["private_key"]).replace("\\n", "\n")
                return data
        except (ValueError, TypeError):
            pass
    try:
        decoded = base64.b64decode(cleaned).decode("utf-8")
        data = json.loads(decoded)
        if isinstance(data, dict) and data.get("private_key") and data.get("client_email"):
            data["private_key"] = str(data["private_key"]).replace("\\n", "\n")
            return data
    except (ValueError, TypeError, UnicodeDecodeError):
        pass
    return None


def _build_firebase_credential():
    """Build a firebase_admin credentials.Certificate from env/secrets or return None."""
    from firebase_admin import credentials

    sa_json = _parse_service_account_json(get_config_val("FIREBASE_SERVICE_ACCOUNT_JSON"))
    if sa_json:
        return credentials.Certificate(sa_json)

    sa_path = get_config_val("FIREBASE_SERVICE_ACCOUNT_PATH")
    if sa_path and os.path.isfile(sa_path):
        return credentials.Certificate(sa_path)

    client_email = get_config_val("FIREBASE_CLIENT_EMAIL")
    private_key = get_config_val("FIREBASE_PRIVATE_KEY")
    project_id = get_firebase_project_id()
    if client_email and private_key:
        cert_dict = {
            "type": "service_account",
            "project_id": project_id,
            "client_email": client_email,
            "private_key": private_key.replace("\\n", "\n"),
            "token_uri": "https://oauth2.googleapis.com/token",
        }
        return credentials.Certificate(cert_dict)

    return None


def is_firestore_configured() -> bool:
    """
    Returns True if inline service account JSON (raw or base64), a valid service
    account file path, or client_email/private_key env vars are provided.
    """
    if _parse_service_account_json(get_config_val("FIREBASE_SERVICE_ACCOUNT_JSON")):
        return True

    sa_path = get_config_val("FIREBASE_SERVICE_ACCOUNT_PATH")
    if sa_path and os.path.isfile(sa_path):
        return True

    client_email = get_config_val("FIREBASE_CLIENT_EMAIL")
    private_key = get_config_val("FIREBASE_PRIVATE_KEY")
    if client_email and private_key:
        return True

    return False


def ensure_firebase_app() -> bool:
    """
    Ensure the default firebase_admin app is initialized (for Auth verification
    and Firestore access). Returns True if initialized, False if unconfigured.
    """
    global _FIREBASE_INITIALIZED
    with _FIREBASE_APP_LOCK:
        try:
            import firebase_admin

            if firebase_admin._apps:
                _FIREBASE_INITIALIZED = True
                return True

            cred = _build_firebase_credential()
            if not cred:
                logger.debug("Firebase service account credentials not found; Admin SDK offline.")
                return False

            project_id = get_firebase_project_id()
            options = {"projectId": project_id} if project_id else None
            firebase_admin.initialize_app(cred, options)
            _FIREBASE_INITIALIZED = True
            logger.info("Firebase Admin initialized successfully.")
            return True
        except Exception as e:
            logger.warning("Could not initialize Firebase Admin SDK: %s", e)
            return False


def get_firestore_client():
    """
    Thread-safe lazy initialization of the Firestore client via firebase-admin.
    Returns the google.cloud.firestore.Client instance, or None if not configured.
    """
    global _FIRESTORE_CLIENT

    if _FIRESTORE_CLIENT is not None:
        return _FIRESTORE_CLIENT

    if not ensure_firebase_app():
        return None

    with _FIREBASE_APP_LOCK:
        if _FIRESTORE_CLIENT is not None:
            return _FIRESTORE_CLIENT
        try:
            from firebase_admin import firestore

            _FIRESTORE_CLIENT = firestore.client()
            return _FIRESTORE_CLIENT
        except Exception as e:
            logger.warning("Could not initialize Firestore client: %s", e)
            return None
