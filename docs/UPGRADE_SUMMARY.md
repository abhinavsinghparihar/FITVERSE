# FITVERSE upgrade summary

## Added

- **Universal model**: Men, Women, Kids (age groups 0-2 to 16-17) and Unisex, with segment-specific measurements, units (cm/in, kg/lb) and validation.
- **Fit Passport wizard**: five short steps, tooltips, optional fields, unit switch that converts typed values, soft warnings that never alter data.
- **Family profiles**: up to 12 per account, independent measurements, fit preference, saved items, Fit Memory and growth records. Export, edit, delete with confirmation.
- **Universal size engine** (`src/lib/universal/engine.ts`): 16 garment categories, ease tables per segment and fit, Gaussian per-dimension scoring, memory adjustments, plain-language explanations, refusal when data is insufficient. Garment length uses a labelled height-based guide, not an invented body measurement.
- **Footwear engine** (`footwear.ts`): foot length/width vs. shoe inside dimensions, India/UK, US and EU conversion, kids growth room, converter.
- **Kids Growth Tracker** (`growth.ts`): records, trends, re-measure reminder, "passport differs" notice, explicit apply.
- **Catalog**: 25 brands, 216 clothing records (the original 50 men's products are kept and mapped in) and 27 shoes. All sample/pending, none verified.
- **Brand Size Wall** (homepage, right after the collection cards, and `/brand-sizes`): enter the size you wear in one brand and see your size in every other brand (for example H&M M = Zara L, Nike S). Tap a brand to get "Buy size X" products. Brand differences are amplified sample offsets, not official charts.
- **3D**: tilt-on-touch/hover cards (collection cards, products, brand wall), a drag-to-rotate volumetric 3D garment, and the original hero 3D. The 3D was previously switched off on ordinary laptops (the lite-performance rule matched 4 or fewer CPU cores); it now turns off only for Save-Data, 2G or reduced-motion.
- **Winter snow** (`SnowFall.tsx`): flakes fall over the page and settle on headings and buttons; mouse or touch sweeps the drifts away with a puff of snow. On by default November to February, with an on/off toggle (bottom-left). Off automatically for reduced-motion users.
- **Fit Memory v2**: per-dimension feedback including too short/too long; edit/delete; garment-family scoping; preference hint.
- **Reverse Fit Finder v2**: sentence parser plus manual filters (brand, category, colour, price, fit, material, size) ranked by passport.
- **Size Translator v2**: all segments and categories, label-caution notes, saved comparisons.
- **Dashboard, Explore, Brands, Footwear, Growth, Family, Demo** pages; homepage collection cards; contact email.
- **Backend**: adapter layer (local, mock-aws, aws), Cognito PKCE sign-in, `/api/v2/*`, Lambda v2 with DynamoDB, updated SAM template, CSP for AWS origins.

## Files

Created: `src/lib/universal/*`, `src/data/universal/*`, `src/components/fv/*`, `src/components/landing/CategoryCards.tsx`, `src/aws/lambda/universal*.ts`, `src/app/{explore,brands,footwear,growth,family,shop,auth,classic}/...`, `src/app/api/v2/*`, `scripts/verify-universal.ts`, `.env.example`, `docs/AWS_DEPLOYMENT_V2.md`, `docs/UPGRADE_SUMMARY.md`.

Modified: `package.json` (scripts only, no new dependencies), `next.config.ts`, `infra/template.yaml`, `scripts/build-lambda.mjs`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/{passport,dashboard,discover,compare,demo}/page.tsx` (now universal), `Navbar.tsx`, `Footer.tsx`, `landing/Hero.tsx`, `landing/ContactSection.tsx`, `src/data/contact.ts`, `src/data/products.ts` (one import line, to avoid a zod dependency in data).

Preserved: all original components, `/classic/*` routes, `/products/[slug]`, the legacy engine, translator, search and API routes.

## Verified in the build environment

| Check | Result |
| --- | --- |
| `npm run verify:universal` (tsx) | 33 of 33 pass |
| Original `verify-engine.ts` | Runs, exit 0 (with a temporary stub for `zod`, which could not be installed; schema-parse paths not covered) |
| TypeScript strict check of `src/lib/universal`, `src/data/universal`, `scripts/verify-universal.ts`, Lambda core and entry | No errors |
| TypeScript check of new `.tsx`/route files | No errors **against hand-written type stubs** for React/Next/lucide (real packages could not be installed) |
| esbuild syntax pass of all new/changed `.tsx` | No errors |
| Lambda v2 bundle (esbuild) | Builds (about 120 KB) and passes `node --check` |

## NOT verified (please run on your machine)

- `npm install`, `npm run typecheck` with real React/Next types, and **`npm run build`**. They could not run here (no network).
- Snow and 3D behaviour (canvas physics, drag rotation, touch sweeping) have not been seen in a browser.
- Rendering in a browser, responsive layout, animation, keyboard and screen-reader behaviour.
- The Cognito sign-in flow, API Gateway, DynamoDB and the SAM deploy (`sam validate` was not run; YAML was only sanity-checked for indentation).
- Original Zod schema paths in the legacy engine test.

If `npm run typecheck` or `npm run build` reports errors, paste them and they can be fixed quickly; the most likely spots are JSX/event typings in `src/components/fv/*`.

## Limitations

- All garment and shoe data is illustrative. Real accuracy needs official, verified size charts.
- Garment length is compared with a height-based guide (flagged in the UI).
- Product visuals are generated silhouettes, not photographs.
- Brand charts for the translator are sample charts derived from base tables plus brand offsets.
- The in-browser data store is local to one browser; cloud sync is opt-in and untested against live AWS.
- Shoe size conversion is a generic formula, not a brand chart.
