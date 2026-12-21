# Design System: DevPilot AI v4.0.0

## 1. Visual Theme & Atmosphere
**Monochrome Graphite × Brushed Coral — High-Contrast Editorial Precision.** A calm dark Zinc/Graphite workspace (zero green wash, zero neon glows) featuring crisp **`#FAFAFA` primary CTAs** and a restrained, warm **Brushed Coral (`#E06D53`)** micro-accent. Inspired by Linear × Vercel × Resend.

- **Density:** Airy editorial launch on `/` (4/10); Focused Cockpit inside `/app/*` (7/10).
- **Variance:** Asymmetric bento & monumental hero on `/` (8/10); distinct layouts per module.
- **Motion:** Restrained spring-damped transitions (5/10), strictly respecting `prefers-reduced-motion`.
- **Brand Tagline:** `BUILD. PREPARE. GET HIRED.`

## 2. Color Palette & Roles
- **Graphite Canvas (`#09090B`)** — Primary viewport background. Never pure `#000000`.
- **Sidebar Surface (`#0D0D11`)** — Collapsible navigation rail and alternating bands.
- **Card Surface (`#121216`)** — Primary panels, tables, and bento frames.
- **Elevated Surface (`#1A1A21`)** — Hover rows, tooltips, active pills, secondary buttons.
- **Code / Inset Well (`#0B0B0E` / `#08080A`)** — Input wells, AST editor, document pane.
- **Structural Borders:** Subtle `#1D1D24` | Default `#272730` | Strong `#3A3A47`.
- **Primary CTAs:** Crisp off-white **`#FAFAFA`** with `#09090B` ink (hover `#E4E4E7`). Zero loud glows.
- **Micro-Accent — Brushed Coral (`#E06D53`)** — Logo middle wing & `AI` wordmark, eyebrow hairline/dot, active tab indicator, delicate `1px` `horizon-edge`, and candidate radar trace. Hover `#EA7E66`.
- **Supporting Neutrals & Sky:** Ice `#E4E4E7` | Benchmark Sky `#7DD3FC` (sparingly for reference traces).
- **Typography Colors:** Primary `#FAFAFA` | Secondary `#A1A1AA` | Muted `#71717A`.
- **Semantic Status:** Strong `#22C55E` | Warning `#F59E0B` | Critical `#EF4444`.

## 3. Typography Rules
- **Display & Headings (`Space Grotesk`):** Monumental hero (`clamp(2.65rem, 6.4vw, 5.25rem)`, `-0.04em` tracking) and crisp section titles.
- **Body & UI (`DM Sans`):** High-legibility UI prose (zero `Inter`).
- **Metrics & Code (`JetBrains Mono`, `tabular-nums`):** Scores, dates, commit counts, AST Big-O outputs.
- **Wordmark (`Michroma`, weight `400`):** Exact original 3-polygon forward-arrow symbol (`viewBox="0 0 315 193"`) with Signal Coral middle wing + **`DevPilot AI`**.

## 4. Key Component & Web Platform Patterns
- **Native `<dialog>` modal** (`ByokModal.tsx`) with `showModal()`, `closedby="any"` (+ light-dismiss pointer fallback), `overscroll-behavior: contain`, and `Esc`/focus return.
- **`oklab`-blended skeletal loaders** (`ModuleLoadingSkeleton`) respecting `prefers-reduced-motion` and `forced-colors`.
- **Responsive `@container` stacked tables** with sticky headers and `role="region"` keyboard scroll wrappers.
- **Sleek `.no-scrollbar` tab strips**, native `<details>` FAQ accordions, `accent-color`, `::selection`, `:user-invalid`, and `resize-y` textareas.

## 5. Landing Page (`/`) Structure
1. Sticky translucent Graphite header + Coral **`Get Started`** button.
2. Monumental left-aligned headline (`Your Career Copilot for Engineering Success.`) + asymmetric copy/CTA row + full-width `horizon-edge` 4-tab interactive console stage.
3. Asymmetric **12-column Engineering Bento** showcasing all 5 modules distinctly (Resume diff, Repo hygiene matrix, Audio waveform strip, Line-numbered Python AST editor, Full-width ERS Radar Preview).
4. Hairline *Typical AI tool vs DevPilot AI* contrast table.
5. Border-top 3-step workflow row + 4/8 split `<details>` FAQ.
6. `horizon-edge` closing launch CTA band + minimal footer.
