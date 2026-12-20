# FITVERSE

### One Body. Every Brand. The Right Fit.

FITVERSE is a universal clothing fit intelligence platform. A person creates one private **Fit Passport** from body measurements and a preferred fit. FITVERSE then compares those measurements with individual garment measurements to recommend a size, explain the match, translate labels between brands, and learn from post-purchase feedback through **Fit Memory**.

This repository is a complete, working hackathon prototype built with Next.js 15, TypeScript, Tailwind CSS v4, Framer Motion, GSAP, Lenis and Recharts.

> **Data honesty:** every current product, brand chart and garment measurement is clearly labelled **sample demo data**. None of it is an official brand size chart. FITVERSE is independent and not affiliated with the brands named in the demo.

---

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production build:

```bash
npm run typecheck
npm run build
npm run start
```

Useful checks:

```bash
npm run verify:engine   # deterministic engine, Fit Memory, translator, query parser assertions
npm run build:lambda    # bundles the AWS Lambda handler to dist/lambda/index.mjs
```

No environment variables or cloud credentials are needed for local mode.

---

## What judges can try in 5 minutes

1. Open the landing page. The hero **fit map** shows one sample passport connected to five brands with live-computed sizes. Switch between T-Shirts, Shirts and Jeans.
2. Click **Try the live demo** or open `/demo`. The sample workspace is loaded automatically and labelled as sample data.
3. Open the sample dashboard (`/dashboard`). See the Fit Passport summary, recent recommendations, saved products, Fit Memory and a brand-by-brand comparison.
4. Open the **H&M Everyday Regular Fit Tee** from the demo page. With the seeded sample feedback (chest ran tight, length ran short), the recommendation is **L at 92%**. Without feedback it is **M at 94%**. The product page shows every dimension score and the Fit Memory adjustments.
5. Use **Add sample fit feedback** on a product. Keep size L, mark chest **Too loose**, shoulders **Perfect**, length **Perfect**, and save. The H&M tee moves from L at 92% to M at 93%. The entry appears in the dashboard Fit Memory list, where it can be edited or deleted.
6. Open `/discover` and click the example search **“Find black oversized T-shirts with a relaxed shoulder fit and regular length”**. It resolves to three live demo matches ranked by fit confidence.
7. Open `/compare`. The default is **H&M M → Zara M (estimated equivalent)** at 95% label compatibility, with chest, shoulder and length differences and a chart across all ten demo brands.
8. Create your own Fit Passport at `/passport`. Use the cm/inches toggle, skip irrelevant measurements by choosing a category focus, and try the validation errors.

The full recording plan is in [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md).

### Sample demo profile

| Field | Value |
| --- | --- |
| Height | 167 cm |
| Weight | 60 kg |
| Chest | 90 cm |
| Waist | 76 cm |
| Shoulder width | 42 cm |
| Preferred fit | Regular |
| Hip / Inseam | Not set (bottom recommendations are waist-led and say so) |

---

## Feature tour

| Area | Route | What works |
| --- | --- | --- |
| Landing page | `/` | Editorial hero with live fit map, brand marquee, how-it-works, live brand compare, engine explainer, Fit Memory before/after, supported brands, GSAP scroll-revealed manifesto, FAQ, magnetic CTA |
| Fit Passport | `/passport` | Three-step onboarding, category focus, relevant-only measurements, optional hip/inseam, validation with Zod, cm/inches + kg/lbs conversion, measurement illustrations, progress indicator, edit mode |
| Universal Size Engine | product pages, APIs, tables | Deterministic weighted scoring, alternative size, dimensions comparison, data coverage, confidence, plain-language explanation, safety floors, unavailable state |
| Product pages | `/products/[slug]` | 50 statically generated demo products, vector garment artwork, garment chart, inspect any size, Fit Memory feedback form, save, related products |
| Reverse Fit Finder | `/discover` | Rule-based natural-language parsing (colour, category, fit, shoulder, length, material, budget, size, brand), eight structured filters, price ceiling, ranking by fit confidence |
| Size Translator | `/compare` | Brand-to-brand label comparison, measurement differences, compatibility score, alternative candidate, Recharts bar chart across brands, explicit label caveats |
| Fit Memory | `/dashboard#fit-memory` | Seeded sample entry, add/edit/delete feedback, adjustments applied to future recommendations, body measurements never auto-modified |
| Dashboard | `/dashboard` | Passport summary, completeness, recent recommendations, Fit Memory editor, saved products, brand comparison, export JSON, delete all local data, demo reset/exit |
| Demo mode | `/demo` | Auto-loads sample workspace, 30-second story, five-step click path, live before/after Fit Memory proof |
| Privacy notes | `/privacy` | Local-first demo behaviour, Fit Memory rules, user controls, prepared AWS privacy model |
| Local APIs | `/api/*` | `health`, `recommend`, `translate`, `discover` route handlers running the same modules as the UI |
| AWS path | `infra/`, `src/aws/`, `docs/` | AWS SAM template, bundled Lambda handler, catalog integrity job, seed script, deployment guide |

### What is real vs. prepared

| Claim | Status |
| --- | --- |
| Landing, Passport, Dashboard, Discover, Compare, Demo, Privacy pages | **Implemented and working locally** |
| Deterministic engine, Fit Memory, translator, query parser | **Implemented and asserted** by `npm run verify:engine` |
| Local profile, saved products, feedback and recent matches | **Implemented** with browser local storage and JSON export/delete |
| Product illustrations | **Original in-house vector artwork**; no official product photos are claimed |
| Brand charts and product measurements | **Sample demo data only**; not official |
| Local Next.js API routes | **Implemented** and runnable with `npm run dev` |
| Amazon Cognito, API Gateway, Lambda, DynamoDB, S3, EventBridge | **Prepared as infrastructure code and a Lambda bundle; not deployed or tested against a live AWS account in this build** |
| Amazon Amplify hosting | **Build spec and guide included; not deployed** |
| Frontend calling AWS API Gateway / Cognito sign-in | **Not wired**. Local mode is the working demo. See limitations below. |

---

## Tech stack

- **Framework:** Next.js 15 App Router, React 19, TypeScript (strict, no `any`)
- **Styling:** Tailwind CSS v4 with CSS variables in `src/app/globals.css` (no `tailwind.config.ts` needed)
- **Motion:** Framer Motion, GSAP + ScrollTrigger, SplitType, Lenis (`lerp: 0.05`), CSS keyframes
- **Icons:** Lucide React
- **Charts:** Recharts
- **Validation:** Zod
- **Local data:** seeded TypeScript catalog plus browser local storage
- **AWS path:** AWS SAM, Node.js 20 Lambda, DynamoDB DocumentClient, Cognito, API Gateway, S3, EventBridge

---

## How the Universal Size Engine works

The engine lives in [`src/lib/engine.ts`](src/lib/engine.ts). It is deterministic and explainable.

1. **Target per dimension.** For each relevant dimension, FITVERSE builds a target garment measurement:

   `target = body measurement + preferred ease + Fit Memory adjustment`

   - Tops: chest, shoulder width, length. Length target is guided by height (`height × category factor + preference offset`) because torso length is not collected.
   - Bottoms: waist, hip, inseam. Hip and inseam are only included when the passport has them.
2. **Dimension score.** Each candidate size is scored against the target:

   `match = 100 × exp(−0.5 × (difference / sigma)²)`

   where `difference = garment measurement − target`.
3. **Safety floor.** If a garment is smaller than the body itself (for example, garment chest below body chest + 2 cm), that dimension score is multiplied by `0.55`, so a too-small garment cannot win on other dimensions.
4. **Weighted fit score.**
   - Tops: chest 45%, shoulder 25%, length 30%
   - Bottoms: waist 42%, hip 30%, inseam 28%
   - If a dimension is missing, remaining weights are renormalised and data coverage is reported.
5. **Confidence.**

   `confidence = round(fit score × data-quality factor × coverage factor)`

   - Data-quality factor: verified 1.0, demo 0.94, pending/unverified 0.85.
   - Coverage factor: `0.88 + 0.12 × share of group weight actually available`.
   - Confidence is capped at 98%.
6. **Selection.** Highest fit score wins. Near-ties resolve toward extra room for relaxed/oversized preferences. The second-best size is returned as the alternative. A margin below 3 points triggers a “between sizes” note.
7. **Honesty states.** If a product has no usable garment dimensions, the result is `available: false` with a reason. Demo results always carry `isEstimate: true` and a demo label. The engine never invents missing data.

Exact constants, ease tables and memory rules are documented in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### Fit Memory

Post-purchase feedback is stored as a `FitMemoryEntry` (chest/shoulders/length for tops; waist/length-inseam for bottoms). For a new product:

- Same category: weight 1.0. Same top/bottom group but different category: 0.35. Same fit type: ×1.15.
- Signals are summed, capped and rounded: chest ±6 cm, shoulder ±2.5 cm, length ±4 cm, waist ±4 cm, hip ±4 cm, inseam ±4 cm.
- Feedback only shifts target ease. **Body measurements are never modified.**
- Every adjustment reason is returned by the engine and displayed in the UI.

---

## Brand and product database

- **Brands:** H&M, Zara, Nike, Adidas, Levi's, Uniqlo, Puma, Rare Rabbit, Snitch, Bewakoof.
- **Categories:** T-Shirts, Shirts, Jeans, Trousers, Hoodies.
- **Products:** 50 demo products (one signature product per brand per category), all with explicit garment charts.
- Every product carries:
  - `verificationStatus` (`demo` for all current records)
  - `measurementSource` (`FITVERSE demo dataset (sample, not official)`)
  - `lastCheckedAt`
  - `imageKey` (the future S3 object key)
  - `availableSizes`, `sizeChart`, `fitType`, `shoulderFit`, `lengthFit`, colour, material family and price in INR

Adding a verified chart later does **not** require modifying the recommendation engine: add the chart and product record with `verificationStatus: "verified"` and a real source, and the engine will use it with a 1.0 data-quality factor. The daily maintenance job demotes any record that claims “verified” without explicit chart evidence.

---

## Privacy and security in local mode

- Measurements are sensitive. In local mode, they are written only to `localStorage` in this browser.
- The app does not request a name, email, phone number or payment details.
- Weight is stored for reference and is not used by the engine.
- Dashboard controls: export workspace JSON, edit/delete individual Fit Memory entries, delete all local data.
- Demo mode uses a separate workspace from personal mode. Creating a passport from demo mode saves to the personal workspace and leaves demo mode.
- No analytics, ad pixels or third-party tracking scripts are included.
- Secrets and tokens are not placed in frontend code.

Read the in-app notes at `/privacy`.

---

## Local API routes

All routes run the same engine modules as the UI.

| Method | Route | Body |
| --- | --- | --- |
| `GET` | `/api/health` | — |
| `POST` | `/api/recommend` | `{ "profile": FitProfile, "productId": "hm-everyday-tee", "fitMemory": [] }` |
| `POST` | `/api/translate` | `{ "sourceBrandId": "hm", "targetBrandId": "zara", "category": "T-Shirts", "size": "M" }` |
| `POST` | `/api/discover` | `{ "query": "black oversized tees", "filters": {}, "profile": null, "fitMemory": [] }` |

Example:

```bash
curl -s http://localhost:3000/api/translate \
  -H "Content-Type: application/json" \
  -d '{"sourceBrandId":"hm","targetBrandId":"zara","category":"T-Shirts","size":"M"}'
```

Responses include `ok`, data or error details, and never expose secrets.

---

## AWS architecture (prepared, not deployed)

```
Next.js on AWS Amplify
        │  Cognito ID token (Authorization: Bearer …)
        ▼
Amazon API Gateway (REST, Cognito authorizer)
        │
        ▼
AWS Lambda — fitverse-fit-engine
  ├─ Amazon DynamoDB: profiles, products, feedback
  ├─ deterministic engine, translator, finder modules
  └─ Amazon S3: private product images bucket
        ▲
Amazon EventBridge (daily schedule) → Lambda catalog integrity job
```

Included files:

- [`infra/template.yaml`](infra/template.yaml) — SAM template with Cognito user pool and client, API Gateway with authorizer, Lambda functions, three DynamoDB tables (SSE + PITR), private versioned S3 bucket, EventBridge daily schedule
- [`src/aws/lambda/handler.ts`](src/aws/lambda/handler.ts) — bundled Lambda code: profile CRUD, feedback create/list/delete, recommend, translate, discover
- [`aws/lambda/maintenance/index.mjs`](aws/lambda/maintenance/index.mjs) — daily catalog trust check
- [`scripts/build-lambda.mjs`](scripts/build-lambda.mjs) — esbuild bundler
- [`scripts/seed-aws.ts`](scripts/seed-aws.ts) — seeds the 50 labelled demo products
- [`amplify.yml`](amplify.yml) — Amplify Hosting build spec

**Important limitations:**

- No AWS credentials were configured while building this repository. The Lambda bundle builds and the SAM template is included, but the stack was **not validated with the AWS SAM CLI, deployed, or exercised against AWS**.
- The Next.js UI does not call API Gateway and does not include a Cognito sign-in screen. Hooking those up is the remaining step for a cloud deployment. Today the local-first mode is the functioning product.
- The S3 bucket is created but the current UI uses original vector garment artwork; upload real product images and reference them by `imageKey` when available.

Full instructions: [`docs/AWS_DEPLOYMENT.md`](docs/AWS_DEPLOYMENT.md).  
Architecture details: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Project structure

```
src/
  app/
    page.tsx                 Landing page
    passport/                Fit Passport onboarding
    dashboard/               Personal dashboard
    demo/                    Guided live demo
    discover/                Reverse Fit Finder
    compare/                 Size Translator
    products/[slug]/         50 static product pages
    privacy/                 Privacy notes
    api/                     health, recommend, translate, discover
    layout.tsx, globals.css
  components/
    landing/                 Hero, marquee, sections, memory, FAQ, CTA
    providers/               FitverseProvider (local workspaces, storage)
    ui/                      GarmentVisual, measurement glyphs, Reveal, MagneticButton, ScrollRevealText
    Navbar, Footer, SmoothScroll, HeroFitVisual, BrandFitTable, BrandComparisonChart
    PassportWizard, DashboardView, ProductDetail, ProductCard, ReverseFitFinder, SizeTranslator, DemoExperience
  data/
    brands.ts                Demo brand base charts and offsets
    products.ts              50 demo products with garment charts
    demo.ts                  Sample Fit Memory, saved items, recent matches
  lib/
    types.ts, profile.ts, engine.ts, translator.ts, search.ts, api-schemas.ts, utils.ts
  aws/lambda/handler.ts      AWS Lambda source
aws/lambda/maintenance/      Daily catalog integrity function
infra/template.yaml          AWS SAM stack
scripts/                     verify-engine, build-lambda, seed-aws
docs/                        Architecture, AWS deployment, demo script
```

---

## Design system

- Warm off-white background `#F5F3EF`, soft grey `#EAE7E1`, ink `#0A0A0A`, electric indigo accent `#4C3DF5`, lavender `#E8E3FF`.
- Satoshi (Fontshare) for display and UI, Instrument Serif for editorial italic accents, with system fallbacks.
- Persistent SVG fractal-noise grain (`opacity 0.035`, `mix-blend-multiply`).
- Massive tight-tracked type, rounded 20–32px cards, hairline borders, restrained motion.
- Lenis smooth scrolling (`lerp 0.05`) synchronised with GSAP ScrollTrigger, reduced-motion fallbacks.
- Fully responsive: single-column mobile layouts, sticky dashboard/brand panels on desktop, no horizontal page overflow.

---

## Known limitations and next steps

- All brand charts and product measurements are demo data. Real charts need licensing/verification and a `verifiedChartId` before being marked verified.
- The sample profile has no hip or inseam, so bottom recommendations are waist-led by design. Add them in your own passport for fuller coverage.
- Local data is tied to this browser; it does not sync across devices. Cloud sync requires wiring Cognito and API Gateway.
- Fit Memory has no server-side model; it is an explicit, weighted set of target adjustments. This is intentional for explainability.
- Tops’ length target uses height as a proxy for torso length. It is a garment-length guide, not an inferred body measurement. The UI states this.
- Product vector illustrations are intentional placeholders for product photography.
- No automated browser tests are committed. Engine logic is asserted via `npm run verify:engine`; the main UI flows are intended for manual verification and the recorded demo.

---

## Security, performance & contact (latest update)

**Security**
- Strict security headers on every response (CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP/CORP). HSTS and `upgrade-insecure-requests` switch on automatically on AWS Amplify, or locally with `FITVERSE_HTTPS=1`.
- All `POST /api/*` routes go through `src/lib/security.ts`: same-origin check, JSON-only, body-size cap, per-client rate limit (in-memory; use API Gateway throttling / AWS WAF for a shared limit in production), plus Zod validation.
- API responses are `no-store`. No secrets in frontend code. Measurements stay in the browser (localStorage) in this local-first demo.

**Low-end device performance**
- `<html data-perf="lite|full">` is set before first paint (low RAM, 4 or fewer CPU cores, Save-Data, 2G, reduced motion -> `lite`).
- Lite mode removes grain overlay, big blurs, backdrop-filter, pulse animations, smooth-scroll JS and the 3D tilt. Layout and content are unchanged.
- The 3D feel is pure CSS transforms (`Tilt3D`): no WebGL, no canvas, no extra libraries.

**Photos**
- Put images in `public/photos/` (`lookbook-1.jpg`, `lookbook-2.jpg`, `lookbook-3.jpg`). Until then a clean garment illustration is shown.

**Contact**
- GitHub and LinkedIn live in `src/data/contact.ts` and appear in the Contact section and footer.
