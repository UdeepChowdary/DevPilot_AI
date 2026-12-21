# DevPilot AI v4.0.0 — Design System & Brand Spec

**Official Direction:** **Obsidian Engineering Console**
**Brand Tagline:** `Build. Prepare. Get Hired.`
**Hero Headline:** `Your Career Copilot for Engineering Success.`
**Supporting Copy:** `Build skills, analyse your profile, practise interviews and track your placement readiness — all in one place.`
**Applies to:** `frontend/` (Next.js App Router + React 19 + TypeScript + Tailwind CSS + Framer Motion + GSAP on `/` + Apache ECharts)

---

## 1. Brand Identity & Logo Assets

The exact original 3-polygon geometric forward-arrow symbol (`viewBox="0 0 315 193"`) is preserved identically across every logo variation:

- Upper swept wing: `70,0 153,0 315,135.5 231,135.5`
- Middle-left wing: `0,82 85,82 149,135.5 66,135.5`
- Bottom swept wing: `149,135.5 231,135.5 165,193 93,193`

Wordmark: **`DevPilot AI`** using `Michroma` (`weight: 400`, letter-spacing `0.05em–0.06em`) with emerald `#42D6A4` emphasis on `AI`.

Assets under `frontend/public/brand/` and `frontend/src/`:
- `logo-primary.svg`, `logo-dark.svg`, `logo-light.svg`
- `logo-mono-white.svg`, `logo-mono-dark.svg`
- `symbol.svg`, `symbol-dark.svg`
- `app-icon.svg`, `app-icon-gradient.svg`
- `frontend/src/app/icon.svg` (App Router favicon)
- `frontend/src/components/brand/DevPilotLogo.tsx` (`DevPilotSymbol` + `DevPilotLogo`)

---

## 2. Official Color Tokens

| Token | CSS Variable | Hex | Role |
| --- | --- | --- | --- |
| Background | `--bg-background` | `#090D12` | Viewport / page canvas |
| Sidebar | `--bg-sidebar` | `#0D131B` | Persistent collapsible navigation sidebar & section bands |
| Surface | `--bg-surface` | `#121A24` | Cards, panels, console chrome |
| Elevated Surface | `--bg-elevated` | `#192431` | Hover states, active pills, secondary buttons |
| Inset / Code Well | `--bg-inset` / `--bg-code` | `#0B1017` | Input wells, editor panes |
| Border Subtle | `--border-subtle` | `#1C2734` | Dividers, gauge track |
| Border | `--border-default` | `#263442` | Card, sidebar, and input hairlines |
| Border Strong | `--border-strong` | `#36495C` | Focused borders, modal outlines |
| Primary Emerald | `--accent-emerald` | `#42D6A4` | Primary CTA, active nav indicator, brand `AI` |
| Secondary Blue | `--accent-blue` | `#62A8FF` | Secondary interaction, benchmark traces, ML mode |
| Primary Text | `--text-primary` | `#F4F7FA` | Headings, active labels, scores |
| Secondary Text | `--text-secondary` | `#9BA9B8` | Body copy, descriptions, nav labels |
| Muted Text | `--text-muted` | `#647487` | Captions, placeholders, axis ticks |
| Success | `--color-success` | `#35D399` | Strong / passing signals |
| Warning | `--color-warning` | `#F5B84B` | Moderate / attention signals |
| Danger | `--color-danger` | `#F07178` | Critical gaps / anti-patterns |

---

## 3. Typography

Loaded via `next/font/google` in `frontend/src/app/layout.tsx`:

- **Display / Headings:** `Space Grotesk` (`--font-space-grotesk`)
- **Body / UI:** `Inter` (`--font-inter`)
- **Code / Metrics / Scores:** `JetBrains Mono` (`--font-jetbrains-mono`, `tabular-nums`)
- **Wordmark:** `Michroma` (`--font-michroma`, weight `400`)

---

## 4. Spacing, Geometry & Motion

- **Spacing:** Consistent `4px` base grid.
- **Border Radius:** Panels `10px`, Controls `6px`, Badges `4px`.
- **Charts:** Apache ECharts theme `devpilot-obsidian` (`echartsTheme.ts`) — zero Plotly.
- **Motion:** `MotionConfig reducedMotion="user"`, Framer Motion shared-element active tabs (`layoutId`) and subtle entrance fades; GSAP strictly scoped to `/` (`LandingChoreo.tsx`).

---

## 5. Route Architecture

- `/` — Public marketing landing page (`Get Started`, `Explore Features`, interactive specimen, 5-module overview, how it works, architecture/privacy, FAQ, CTA, footer — zero fake testimonials/stats)
- `/auth` — Firebase Auth Sign In / Sign Up / Reset + Offline Guest Mode
- `/app/dashboard` — Unified Engineering Readiness Score, 4-pillar radar, 4-week sprint strategy, milestones, Application Pipeline (Kanban + Table, `#pipeline` anchor), executive PDF dossier export
- `/app/resume` — PDF/DOCX/TXT upload, JD alignment, proven-vs-claimed skill matrix, split-pane bullet diff audit, parsed section inspector, PDF report
- `/app/github` — Profile & deep repo inspection (tests, CI, manifests, README depth, exact `Link`-header commits), recruiter coach, markdown & PDF export
- `/app/interview` — Distraction-free interview room with live elapsed timer, mic status pill, 24-bar `AudioWaveform`, `webm/opus` transcription, rubric progress, adaptive follow-up probe, PDF report
- `/app/leetcode` — GraphQL contest/recency telemetry, 8-pillar radar, sub-pattern grid, adaptive roadmap, Python AST complexity editor (`solution.py`), PDF report
- `/app/settings` — Browser-only Gemini BYOK & GitHub PAT (`sessionStorage`), Firebase Auth/Sync status, live `GET /api/v1/health` backend diagnostics, local session reset
