# Contributing to DevPilot AI

Thanks for your interest in improving **DevPilot AI**! Contributions that make engineering career prep more honest, accurate, and accessible are very welcome.

## Local Development

```bash
# Backend (FastAPI, Python 3.10+)
pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --reload --port 8000

# Frontend (Next.js 15, Node 20+)
cd frontend
npm install
npm run dev
```

## Before Opening a Pull Request

Please verify zero regressions:

```bash
# Python & FastAPI test suites (292 tests)
pytest tests -q
pytest backend/tests -q

# Frontend typecheck & production build
cd frontend
npm run typecheck
npm run build
```

## Guardrails

- **No fabricated metrics:** Never invent placeholder percentages, fake rankings, or mock pipeline rows outside explicit opt-in `Try Demo` payloads marked `_isDemo: true`.
- **Secret hygiene:** Never commit `.env`, `serviceAccountKey.json`, or API keys. Keep BYOK keys browser-only (`sessionStorage`).
- **Keep pure-Python engines pure:** Business logic lives in `utils/` so both the FastAPI backend and legacy Streamlit app stay in sync.
- **Minimal, focused PRs:** One fix or feature per PR with clear before/after notes (screenshots for UI changes).

## Issues & Ideas

- Found a bug? Open a [Bug Report](.github/ISSUE_TEMPLATE/bug_report.md).
- Have an idea? Open a [Feature Request](.github/ISSUE_TEMPLATE/feature_request.md).
- Looking for a starting point? Check issues labelled `good first issue`.
