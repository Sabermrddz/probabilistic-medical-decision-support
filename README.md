# MediBayes

A medical decision-support app that ranks ten common conditions from symptoms and risk factors using **exactly two methods**: **Naive Bayes** and a **Bayesian network**. It runs entirely in the browser (pure TypeScript inference), shows every multiplication behind a result, and explains every symptom and condition name on hover.

Design concept: "clinical blueprint" — calm, precise, scientific. See [`docs/design-system.md`](docs/design-system.md).

## Pages

| Route | What it does |
|---|---|
| Welcome overlay | Shown once per session before the app, with a curtain transition into Home. |
| `/` | Home with an animated 3D body (lazy-loaded; SVG fallback on mobile / no WebGL). Hotspots filter the symptom picker. |
| `/diagnosis` | Wizard: profile → symptoms → results (ranked bars, donut, history chart, "why this result", best next question, decision support, method comparison, math breakdown). |
| `/model` | Model explorer: P(symptom \| disease) heatmap and an interactive Bayesian-network graph with CPT popovers. |
| `/sensitivity` | Sliders for priors and one likelihood, with a live posterior and a sweep chart. |
| `/patients` | Three test patients (mild, classic, ambiguous) with results from both methods, the math breakdown and PNG / PDF export. |
| `/methods` | Both methods in plain English: animated KaTeX formulas, worked examples with real numbers, sources. |

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # Vitest (24 tests)
npm run build && npm start
```

Regenerate the model file from the compact tables in `scripts/build-model.mjs`:

```bash
npm run model:build  # writes src/data/model.json
```

Requirements: Node 20+. The app itself needs no database or API keys. The `/api/health` route and `src/db` are starter-template infrastructure used only for the platform health check.

## Architecture

```
src/
  app/                    Next.js App Router pages (thin: they render feature components)
  components/
    shell/                AppShell, Nav, Welcome (once per session, reduced-motion aware)
    home/                 HeroStage, BodyScene (react-three-fiber), BodyFallback, bodyLayout
    diagnosis/            Wizard, steps, ResultsDashboard, MathBreakdown + MathTables (KaTeX)
    charts/               PosteriorBars, DonutChart, HistoryChart (Recharts), WhyPanel, ComparisonView
    model/                Heatmap, NetworkGraph
    methods/              AnimatedFormula, MethodBlocks, MethodsView
    sensitivity/ patients/
    hint/                 TermHint (every symptom / disease name), HintHost (single portal), cards
    ui/                   Panel, Button (magnetic, ripple, loading, success), SlidingToggle, Tabs, ...
  lib/
    inference/            Pure TS engine: naiveBayes, bayesNet, trace, insights, examples, tests
    model.ts, modelSchema.ts   Zod-validated model.json -> numbers for the engine
    glossary.ts           Zod-validated glossary.json (21 symptoms, 11 diseases)
    colors.ts, tokens.ts  Design tokens (disease palette, spacing, radii, shadows, springs)
  data/                   model.json, glossary.json, patients.ts
  store/useApp.ts         Zustand store (profile, symptoms, method, wizard step, body region)
docs/design-system.md     Design system
public/models/body.glb    Optimized 3D body (credits in public/ASSETS.md)
```

### How the hint cards work

`<TermHint kind id>` renders a focusable span with data attributes. One `<HintHost />` listens at the document level (hover with a 150 ms open delay, keyboard focus, tap, Escape, outside tap), renders a single portal card with `role="tooltip"`, sets `aria-describedby` on the active term and positions it with Floating UI (flip, shift, arrow, max 320 px). This keeps hundreds of terms (math tables, heatmap, network) cheap.

## The model

- **Diseases (11):** influenza, common cold, COVID-19, allergic rhinitis, strep throat, bronchitis, pneumonia, gastroenteritis, migraine, type 2 diabetes, and "no disease / other".
- **Symptoms (21)**, grouped by body system. **Risk factors (6):** age group, smoker, vaccinated, season, BMI category, family history.
- **Symptom states:** Present, Absent, Unknown. Unknown changes nothing.
- **Data:** `src/data/model.json` holds priors, an 11 × 21 likelihood table, risk multipliers, joint-CPT interactions and population frequencies. Every value is `{ value, source, isAssumed }` and is validated with Zod on load (priors and populations sum to 1, every state has a multiplier, every source exists). Where WHO / CDC / guideline ranges exist, values are rounded midpoints of them; the rest are working estimates. Sources appear only as a small neutral detail in the Model explorer and on the Methods page.

### Naive Bayes

Diseases are mutually exclusive and exhaustive; symptoms are independent given the disease. In log-space:

```
ln score(D) = ln P(D) + Σ ln m_risk(D) + Σᵢ ln P(eᵢ | D)
P(D | e)    = exp(ln score(D) − logsumexp(ln score))
```

Risk factors multiply the prior and the result is renormalized. Unknown risk factors and symptoms are skipped.

### Bayesian network

Risk factors (6 parents) → Disease → Symptoms (21 children). The Disease CPT `P(D | R1..R6)` is the normalized product of the prior, the single-factor multipliers and joint interaction terms (for example older age with smoking). Queries use **inference by enumeration**: sum `P(r) · P(D | r) · Πᵢ P(eᵢ | D)` over every unobserved risk-factor assignment (up to 288 × 11 rows), then normalize. Hidden symptom leaves sum out to exactly 1.

With risk factors fixed and no interaction terms the two methods are mathematically identical (tested). The network differs when risk factors interact or when some are unknown, and the comparison view shows exactly where.

### Math breakdown

`infer()` returns the posterior, top 5, per-symptom log-odds contributions and a full trace: Step 1 priors (and each risk-factor change), Step 2 symptom likelihoods (Unknown rows skipped), Step 3 running products plus the log-space sum (and, for the network, the enumeration table), Step 4 the normalizing total, Step 5 posterior = score ÷ total. The UI renders it with KaTeX and it can be copied or downloaded as Markdown / JSON. Tests assert the trace's final numbers equal the engine output.

## Tests

`npm test` runs Vitest. It covers: `P(Flu)=0.10 …` giving `0.056 / (0.056 + 0.018) = 0.7568`; posteriors summing to 1; Unknown changing nothing (including a brute-force check over all 2¹⁷ hidden symptom assignments); Naive Bayes and the network agreeing when the structure is equivalent; trace numbers equal to the engine's; Zod validation; glossary coverage of every symptom and disease; decision support and the best next question.

## Deploy to Vercel

1. Push the repository to GitHub, GitLab or Bitbucket.
2. In Vercel choose **Add New → Project** and import it. The framework preset is detected as Next.js; keep the defaults (`npm run build`, output `.next`).
3. No environment variables are required.
4. Deploy. Every push to the main branch redeploys automatically.

`public/models/body.glb` is served as a static asset and is only requested after the welcome screen on desktop browsers with WebGL.

## Accessibility and motion

WCAG AA or better: body text 10:1 and 17:1, skip link, visible focus ring on every control, `role="radiogroup"` / `tablist` / `tooltip`, `aria-live` for the top result, keyboard-reachable heatmap cells and network nodes, Escape closes any floating layer. `prefers-reduced-motion` disables the 3D spin, spring travel, formula writing and looping animations.

## Credits

3D model: "CesiumMan" by Cesium, CC-BY 4.0 (modified). Fonts: Fraunces, Inter, JetBrains Mono (OFL). Full details in [`public/ASSETS.md`](public/ASSETS.md).
