## Summary

<!-- Briefly describe what this PR changes and why. -->

Closes #

## Type of Change

- [ ] Bug fix
- [ ] New feature / enhancement
- [ ] UI/UX or accessibility improvement
- [ ] Documentation
- [ ] Security / dependency update

## Verification Checklist

- [ ] `pytest tests -q` passes (core Python engines)
- [ ] `pytest backend/tests -q` passes (FastAPI endpoints)
- [ ] `cd frontend && npm run typecheck && npm run build` passes (if touching `frontend/`)
- [ ] No fabricated metrics, placeholder secrets, `.env`, or `serviceAccountKey.json` files committed
- [ ] Screenshots attached (for UI changes)

## Notes for Reviewers

<!-- Call out any tradeoffs, follow-ups, or edge cases. -->
