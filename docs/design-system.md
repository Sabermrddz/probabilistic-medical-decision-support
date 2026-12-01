# MediBayes design system — "clinical blueprint"

MediBayes is a decision-support tool, so the interface behaves like a well-kept drawing sheet: calm,
exact, annotated. Everything that carries meaning sits on a white or frosted panel; the blueprint grid
is only ever the backdrop.

Single source of truth for tokens: `src/lib/tokens.ts` (TS) mirrored in `src/app/globals.css` (`@theme`).
Disease colors: `src/lib/colors.ts`. If a value is not in one of those files, it should not be in a component.

## 1. Principles

1. **Show the arithmetic.** Numbers are never decoration. Every percentage is mono, tabular and labeled.
2. **Never color alone.** Every colored mark has a name, a number or a pattern next to it.
3. **One accent.** `#2563EB` is the only interactive color. Disease colors identify data, never actions.
4. **Panels, not pages.** Text, charts and the 3D scene always sit on a white/frosted panel (`Panel`).
5. **Asymmetry with a spine.** Layouts use an 8/4 or 7/5 split with a consistent left spine; no rows of identical cards.
6. **Motion explains.** Springs move things that change state (toggle thumb, bars, nav pill). Nothing loops except the network flow and the 3D scene, and both stop under `prefers-reduced-motion`.

## 2. Theme (light only)

| Token | Value | Use |
|---|---|---|
| Background | `#E8F2FF → #FFFFFF` (180°, fixed) | page backdrop |
| Grid | 40px squares, `#BBD7FF` @ ~42% | blueprint lines (`body::before`) |
| Grid dots | blurred `#93C5FD` dots at intersections | `body::after` |
| Ink | `#0F172A` | headings (17:1 on white) |
| Body | `#334155` | paragraphs (10:1 on white, 9:1 on `#E8F2FF`) |
| Accent | `#2563EB` | primary actions |
| Accent hover / pressed | `#1D4ED8` / `#1E40AF` | states |
| Accent focus ring | `rgba(37,99,235,.55)` 3px, 2px offset | `:focus-visible` everywhere |
| Accent disabled | `#BFD3F7` fill, `#475569` text | disabled |
| Accent text on light | `#1E40AF` | links, active nav (8.7:1) |
| Line | `#D6E6FF` / strong `#BBD7FF` | borders |

Dark mode does not exist. `color-scheme: light` is forced.

## 3. Typography

| Role | Font | Notes |
|---|---|---|
| Display | **Fraunces** (variable, optical size) | headings, big numbers in hero moments; soft, slightly wonky serif gives the sheet a "printed plate" voice |
| Body | **Inter** (variable) | 16px minimum, line-height 1.6 |
| Numbers | **JetBrains Mono** | every probability, `font-variant-numeric: tabular-nums` |

Minimums: body 16px, labels 14px, chart text 13px. `text-xs` (12px) is banned. A grep in CI-style check
(`grep -R "text-xs\|text-\[1[0-2]px\]" src`) must return nothing.

Scale (px): 13 chart · 14 label · 16 body · 18 lead · 24 h3 · 32 h2 · 44–64 h1 (clamp).

## 4. Spacing, radii, shadows

- Spacing: 8px grid. Allowed steps: 4 (hairline), 8, 16, 24, 32, 40, 48, 64, 80, 96.
- Radii: chip 8 · control 12 · card 16 · panel 24 · pill 999.
- Shadows (layered, blue-tinted, never black):
  - `card`: `0 1px 0 rgba(37,99,235,.05), 0 2px 6px rgba(15,23,42,.04), 0 14px 32px -12px rgba(37,99,235,.18)`
  - `lift`: card + `0 24px 48px -16px rgba(37,99,235,.28)`
  - `pop` (hint cards, popovers): `0 2px 4px rgba(15,23,42,.06), 0 18px 40px -8px rgba(15,23,42,.22)`
- Panels: `bg-white/85 backdrop-blur`, 1px `#D6E6FF` border, radius 24 (large) or 16 (inner).

## 5. Color for data

Palette in `src/lib/colors.ts`. Each disease keeps one color in charts, legends, badges, hint cards, 3D glows and the network.

| Disease | Color | Hex |
|---|---|---|
| Influenza | blue | `#2563EB` |
| Common cold | teal | `#14B8A6` |
| COVID-19 | indigo | `#6366F1` |
| Allergic rhinitis | green | `#22C55E` |
| Strep throat | red | `#EF4444` |
| Bronchitis | amber | `#F59E0B` |
| Pneumonia | orange | `#F97316` |
| Gastroenteritis | pink | `#EC4899` |
| Migraine | purple | `#8B5CF6` |
| Type 2 diabetes | cyan | `#06B6D4` |
| No disease / other | slate | `#64748B` |

Each disease also has an `ink` shade (≥7:1 on white) used for any colored *text*, and a `soft` tint (12%) for badges.
Heatmap: white → `#BFDBFE` → `#60A5FA` → `#2563EB` → `#1E3A8A`; cell text flips to white automatically.
Risk: green `#16A34A` (low), amber `#F59E0B` (watch), red `#DC2626` (high priority) — always with a text label.

## 6. Motion

Springs (all in `tokens.motion`):

| Name | stiffness / damping / mass | Use |
|---|---|---|
| `snappy` | 520 / 34 / 0.7 | toggles, nav pill, buttons |
| `soft` | 260 / 28 / 1 | panels, shared-layout transitions |
| `pop` | 700 / 30 / 0.8 | hint cards and popovers |
| `magnet` | 180 / 16 / 0.5 | magnetic buttons |
| `bars` | 140 / 22 / 1 | bar charts, counters |

Durations: 150ms (hint open delay), 240ms (fades), 600ms (entrances). Stagger step 60ms.
`MotionConfig reducedMotion="user"` plus a global CSS media query remove transforms/loops for reduced-motion users.

## 7. Components

- **Panel** — the only container. Variants: `frost` (default), `solid`, `inset` (tinted, for nested blocks).
- **Button** — primary / secondary / ghost; magnetic hover, press scale 0.96, icon shifts 2px, ripple, `loading` and `success` states.
- **SlidingToggle** — radiogroup with a spring thumb. Used for Present/Absent/Unknown and method switching.
- **TermHint** — wraps every symptom and disease name. Hover/focus/tap, 150ms open delay, portal, collision-aware, max 320px, 16px text.
- **Charts** — direct labels, mono numbers, 13px+ axis text, one color per disease, legends are HTML so they can host hints.
- **MathTable** — KaTeX cells, colored columns (prior blue · likelihood teal · product amber · total slate · posterior indigo), result cells highlighted, mini bars.

## 8. Iconography

Custom 24px stroke icons (1.75px, round caps) in `src/components/icons.tsx`: one per body system, plus nav and action glyphs.
No emoji anywhere.

## 9. Accessibility

WCAG AA minimum, AAA for body text. Skip link, `:focus-visible` ring on every control, `aria-describedby` for hints,
`role="radiogroup"` for toggles, `role="tablist"` for tabs, `aria-live="polite"` for the top result, keyboard-reachable
heatmap cells and network nodes, `Escape` closes any floating layer, reduced-motion respected.
