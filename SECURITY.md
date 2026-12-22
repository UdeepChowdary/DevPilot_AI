# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `4.0.x` (Next.js 15 + FastAPI) | ✅ Active security fixes |
| `3.x` (Legacy Streamlit) | ⚠️ Critical fixes only |
| `< 3.0` | ❌ Not supported |

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Instead, report them privately using GitHub's built-in **Private Vulnerability Reporting**:

- `https://github.com/UdeepChowdary/DevPilot_AI/security/advisories/new`

Please include:
- A clear description of the vulnerability and potential impact
- Steps to reproduce (or a proof-of-concept request/payload)
- Affected component (`frontend/`, `backend/`, `utils/`, or deployment config)

We aim to acknowledge reports within **72 hours** and share a fix or mitigation plan once triaged.

## Security Architecture Notes

- **BYOK Credentials:** Optional Google Gemini API keys (`X-Gemini-Api-Key`) and GitHub Personal Access Tokens (`X-GitHub-Token`) are stored strictly in browser `sessionStorage` and are never written to server disks, databases, or logs.
- **Server-Side Auth:** Protected cloud-sync endpoints verify Firebase ID tokens server-side using `firebase-admin` (`FIREBASE_SERVICE_ACCOUNT_JSON`).
- **Demo Mode Isolation:** Illustrative Demo Mode payloads (`_isDemo: true`) are guarded against overwriting real user Firestore documents or `sessionStorage` state.
- **API Protections:** FastAPI applies per-IP sliding-window rate limiting (`120/min` general, `30/min` heavy endpoints), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Cache-Control: no-store`.
- **Frontend Headers:** Vercel applies HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Permissions-Policy` (`microphone=(self)` only), and `Content-Security-Policy-Report-Only`.
- **Secret Scanning:** `.gitleaks.toml` and Dependabot monitor commits and dependencies; never commit `.env` or `serviceAccountKey.json`.
