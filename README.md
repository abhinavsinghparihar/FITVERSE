# FITVERSE
### One Body. Every Brand. The Right Fit.

FITVERSE is a clothing and footwear sizing platform. You measure once, keep a private **Fit Passport** for yourself and your family, and get explainable size recommendations across brands.

Supports **Men, Women, Kids and Unisex**, clothing and footwear, in centimetres or inches.

> **Data honesty.** Every garment and shoe measurement in this repository is **sample demo data** (or **pending verification**). Nothing is an official brand size chart, and nothing is labelled "verified" because none has been checked against an official source. See `src/data/universal/verified.ts` to add verified records.

## Run it (Windows PowerShell)

```powershell
cd fitverse
npm install
npm run dev          # http://localhost:3000
```

Checks and production build:

```powershell
npm run typecheck
npm run verify:engine        # original engine tests
npm run verify:universal     # 33 tests: engine, footwear, growth, store, adapters, Lambda core, brand wall
npm run build
npm start
```

or all at once: `npm run check`.

## The main journey

`Open FITVERSE` → `choose Men / Women / Kids / Unisex` → `create a Fit Passport (4 short steps)` → `get your size` → `explore products`

| Page | What it does |
| --- | --- |
| `/` | Hero ("Find My Size", "Explore Brands") and four collection cards |
| `/passport` | Progressive Fit Passport wizard: who, what to shop for, measurements, fit |
| `/dashboard` | My Fit Passport, family, recommended sizes, saved, comparisons, Fit Memory, settings |
| `/family` | Add, edit, export or delete private profiles |
| `/explore`, `/shop/[slug]` | Products ranked by compatibility; size, dimension table, feedback |
| `/brand-sizes` (also on the homepage) | **Brand Size Wall**: your size in 20+ brands from one size; tap a brand to buy |
| `/brands` | Brand directory with verification status counts |
| `/footwear` | Foot length/width to India/UK, US and EU; shoe-specific results; converter |
| `/growth` | Kids Growth Tracker |
| `/discover` | Reverse Fit Finder (natural language and filters) |
| `/compare` | Size Translator between brands |
| `/demo` | Judge-friendly 30-second demo with five fictional people |
| `/classic/*` | The original men's-only prototype, kept intact |

## Feature summary

- Category-specific measurements: Men, Women (bust, underbust), Kids (age group, optional shoulder/sleeve), Unisex.
- Family Fit Passports: up to 12 independent profiles per account.
- Deterministic size engine with recommended and alternative size, per-dimension High/Medium/Low, 0-100 compatibility score, verification status and a plain-language explanation. It never calls a score a probability and says *"Not enough information to recommend a reliable size."* when data is missing.
- Separate footwear engine using foot length (and optional width) against shoe inside measurements.
- Fit Memory: per-dimension feedback (too tight, perfect, too loose, too short, too long), editable and deletable. It never changes body measurements.
- Kids Growth Tracker: records only; updating a passport is always an explicit action.
- 3D interface (tilting cards, drag-to-rotate 3D garment) and winter snow that settles on headings and buttons and is swept away by mouse or touch (toggle bottom-left).
- Reverse Fit Finder, Size Translator, brand database, privacy controls (export, delete profile, delete all data).
- AWS-ready API adapter (local, mock-aws, aws), Cognito Hosted UI sign-in, Lambda v2 + DynamoDB, SAM template. See `docs/AWS_DEPLOYMENT_V2.md`.

## Project layout (new code)

```
src/lib/universal/    types, measurements, units, engine, footwear, growth, finder,
                      translator, store, adapter, auth, api
src/data/universal/   brands, charts, catalog (sample data), demo workspace, verified slot
src/components/fv/    provider, wizard, dashboard, product, footwear, growth, finder, demo views
src/aws/lambda/       universal-core.ts (pure routing), universal.ts (DynamoDB entry)
src/app/api/v2/       stateless engine endpoints
scripts/verify-universal.ts
docs/                 UPGRADE_SUMMARY.md, AWS_DEPLOYMENT_V2.md, CLASSIC_README.md, ...
```

## Contact

Abhinav Singh · thakurabhinavsinghparihar@gmail.com · [GitHub](https://github.com/abhinavsinghparihar) · [LinkedIn](https://www.linkedin.com/in/thakurabhinavsinghparihar)

The original prototype README is preserved in `docs/CLASSIC_README.md`.
