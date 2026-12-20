# FITVERSE Architecture

This document explains how the prototype is built, how the fit engine makes decisions, and where the AWS deployment path fits. For deployment steps see [AWS_DEPLOYMENT.md](AWS_DEPLOYMENT.md).

---

## 1. Design goals

1. **Trust before features.** Every size comes with a reason, a confidence value and a data-quality label. Missing data produces an unavailable state, not a guess.
2. **Deterministic core.** The recommendation engine is pure TypeScript with fixed formulas. It is easy to audit, test and move into AWS Lambda.
3. **Local-first demo.** A judge can run every major flow without credentials, accounts or external services.
4. **Modular AWS path.** Cloud resources, identity, persistence and compute are separated from the engine.
5. **Privacy by default.** Body measurements are treated as sensitive personal data in both the local and cloud designs.

Non-goals for this prototype: official brand chart licensing, checkout/payments, computer vision body scanning, a machine-learning model, and a finished production Cognito sign-in UI.

---

## 2. System context

### Local demo (what runs now)

```mermaid
flowchart LR
    U[Judge / user] --> B[Browser]
    B --> UI[Next.js App Router pages]
    UI --> P[FitverseProvider]
    P --> LS[(Browser localStorage)]
    UI --> E[Universal Size Engine]
    UI --> T[Size Translator]
    UI --> Q[Reverse Fit Finder parser]
    E --> D[Seed catalog: brands + 50 demo products]
    T --> D
    Q --> D
    UI --> API[Next.js API routes]
    API --> E
    API --> T
    API --> Q
    UI --> R[Original vector garment artwork + Recharts]
```

- **Pages are statically generated** except dynamic API route handlers and static params for product pages.
- **Browser storage is the local adapter.** There is no database server in local mode.
- **The API routes are stateless** and accept a profile object in the request; they are useful for curl tests and show the engine contract. The UI calls engine modules directly to keep interactions instant.
- **Visuals:** product illustrations are original inline SVG components (`GarmentVisual`), not external images. Each product still carries an `imageKey` for future S3 objects.

### AWS deployment path (prepared, not deployed)

```mermaid
flowchart TB
    subgraph Client
      A[AWS Amplify Hosting<br/>Next.js app]
    end
    subgraph Identity
      C[Amazon Cognito User Pool<br/>fitverse-users]
      CC[Cognito App Client]
    end
    subgraph Edge
      G[Amazon API Gateway REST<br/>Cognito authorizer]
    end
    subgraph Compute
      L[AWS Lambda: fitverse-fit-engine<br/>profile, feedback, recommend,<br/>translate, discover]
      M[AWS Lambda: fitverse-catalog-maintenance]
    end
    subgraph Data
      DP[(DynamoDB fitverse-profiles<br/>PK userId)]
      DF[(DynamoDB fitverse-feedback<br/>PK userId, SK feedbackId)]
      DC[(DynamoDB fitverse-products<br/>PK productId)]
      S3[(S3 private bucket<br/>product images)]
    end
    EB[Amazon EventBridge<br/>rate 1 day]
    A -- ID token --> G
    G --> L
    C --> G
    CC --> A
    C --> CC
    L --> DP
    L --> DF
    L --> DC
    L -. future signed reads .-> S3
    EB --> M
    M --> DC
```

The local frontend is **not wired** to API Gateway or Cognito yet. The backend stack is ready for that integration; see [AWS_DEPLOYMENT.md](AWS_DEPLOYMENT.md) for the remaining connection steps.

---

## 3. Module map

| Path | Responsibility |
| --- | --- |
| `src/lib/types.ts` | Shared domain types, categories, dimensions, size labels |
| `src/lib/profile.ts` | Demo profile, Zod profile schema, labels, unit conversion helpers |
| `src/lib/engine.ts` | Universal Size Engine and Fit Memory adjustment logic |
| `src/lib/translator.ts` | Brand-to-brand size label comparison |
| `src/lib/search.ts` | Reverse Fit Finder rule-based parser, filters and ranking |
| `src/lib/api-schemas.ts` | Zod schemas shared by local API routes and Lambda |
| `src/data/brands.ts` | Demo brands, base garment charts, brand offsets |
| `src/data/products.ts` | 50 demo products; builds explicit garment size charts from fit offsets |
| `src/data/demo.ts` | Sample Fit Memory, saved items and recent recommendation seeds |
| `src/components/providers/FitverseProvider.tsx` | Personal and demo workspaces, storage, feedback/saved/recent actions |
| `src/app/api/*` | Local HTTP surface: health, recommend, translate, discover |
| `src/aws/lambda/handler.ts` | AWS Lambda source for the same engine plus profile/feedback CRUD |
| `infra/template.yaml` | AWS SAM stack |
| `aws/lambda/maintenance/index.mjs` | Daily catalog trust-maintenance function |
| `scripts/verify-engine.ts` | Executable assertions for engine, memory, translator and parser |
| `scripts/build-lambda.mjs` | esbuild bundle for Lambda |
| `scripts/seed-aws.ts` | Writes the 50 demo products (and optionally a test profile) to DynamoDB |

---

## 4. Domain model

```ts
type FitPreference = "slim" | "regular" | "relaxed" | "oversized";
type Category = "T-Shirts" | "Shirts" | "Jeans" | "Trousers" | "Hoodies";
type Dimension = "chest" | "shoulder" | "length" | "waist" | "hip" | "inseam";

interface FitProfile {
  id: string;
  heightCm: number;
  weightKg: number;                 // stored; never used in scoring
  chestCm?: number; waistCm?: number; hipCm?: number;
  shoulderCm?: number; inseamCm?: number;
  fitPreference: FitPreference;
  categoryFocus: "tops" | "bottoms" | "both";
  updatedAt: string;
  isSample?: boolean;
}

interface Product {
  id: string; slug: string; brandId: string; name: string;
  category: Category; fitType: FitPreference;
  colorName: string; colorFamily: "Black"|"White"|"Blue"|"Beige"|"Grey"; colorHex: string;
  price: number; currency: "INR"; material: string;
  materialFamily: "Cotton"|"Denim"|"Fleece"|"Linen Blend"|"Twill";
  availableSizes: string[];
  sizeChart: Record<string, Partial<Record<Dimension, number>>>; // cm, flat garment
  shoulderFit: "Structured"|"Regular"|"Relaxed"|"Dropped"|null;
  lengthFit: "Cropped"|"Regular"|"Longline";
  description: string; imageKey: string;
  measurementSource: string; verificationStatus: "demo"|"verified"|"pending";
  lastCheckedAt: string;
}

interface FitMemoryEntry {
  id: string; productId: string; productName: string; brandId: string;
  category: Category; fitType: FitPreference; purchasedSize?: string;
  feedback: {
    chest?: "too-tight"|"perfect"|"too-loose";
    shoulders?: "too-tight"|"perfect"|"too-loose";
    length?: "too-short"|"perfect"|"too-long";
    waist?: "too-tight"|"perfect"|"too-loose";
  };
  createdAt: string; updatedAt: string; isSample?: boolean;
}
```

### Measurement conventions

- Chest, waist and hip are **garment circumferences** in cm (flat garment measured around).
- Shoulder, length and inseam are **flat dimensions** in cm.
- Body measurements are also stored in cm; UI conversion to inches/lbs happens only in the form layer.
- Top garment length is compared against a target derived from height. This is an explicit heuristic, not an inferred body measurement.
- All current `sizeChart` values are sample data. Brand base charts live in `brands.ts`; product fit offsets are applied in `products.ts` and materialised into each product's `sizeChart`.

---

## 5. Universal Size Engine

Source: `src/lib/engine.ts`. Entry point: `recommendSize(profile, product, fitMemory)`.

### 5.1 Relevant dimensions

| Group | Dimensions | Weights |
| --- | --- | --- |
| Tops (T-Shirts, Shirts, Hoodies) | chest, shoulder, length | 0.45, 0.25, 0.30 |
| Bottoms (Jeans, Trousers) | waist, hip, inseam | 0.42, 0.30, 0.28 |

If a dimension is not present in the profile or the product chart, it is dropped and remaining weights are renormalised.

### 5.2 Preferred ease

Preferred ease is the room added to a body measurement to create the target garment measurement.

| Preference | Chest | Shoulder | Length | Waist | Hip | Inseam |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| slim | 7 | 1.2 | −2 | 1.5 | 2.5 | 0 |
| regular | 13 | 2.5 | 0.5 | 4 | 5 | 0.5 |
| relaxed | 18 | 4 | 2 | 7 | 8 | 1 |
| oversized | 24 | 6.5 | 4 | 11.5 | 13 | 2 |

Top length target factor by category: T-Shirts `height × 0.405`, Shirts `height × 0.425`, Hoodies `height × 0.41`. Then the preference length offset and any Fit Memory length adjustment are added.

### 5.3 Targets

```
target = bodyCm + preferenceEase + memoryAdjustment     // chest, shoulder, waist, hip, inseam
topLengthTarget = heightCm × categoryFactor + preferenceLengthEase + memoryLengthAdjustment
```

`weightKg` is not an input to any target.

### 5.4 Dimension score

```
difference = garmentCm − targetCm
match = 100 × exp(−0.5 × (difference / sigma)²)
```

| Dimension | Sigma (cm) | “Close” threshold (cm) |
| --- | ---: | ---: |
| chest | 11 | ±3.5 |
| shoulder | 4.5 | ±1.8 |
| length | 6.5 | ±3.5 |
| waist | 7 | ±2.5 |
| hip | 8 | ±3.5 |
| inseam | 5 | ±2.5 |

Status is `tight` if difference is below −threshold, `roomy` if above +threshold, otherwise `close`.

**Safety floor:** if `difference` is not the only signal, the dimension score is multiplied by `0.55` when the garment is smaller than the body itself:

- chest: garment < body chest + 2 cm
- waist: garment < body waist + 0.5 cm
- hip: garment < body hip + 0.5 cm
- shoulder: garment < body shoulder − 0.5 cm

### 5.5 Weighted fit score

```
fitScore = Σ(weight_i × match_i) / Σ(weight_i)       // available dimensions only
```

### 5.6 Confidence

```
dataCoverage   = availableWeight / totalGroupWeight        // 0..1
coverageFactor = 0.88 + 0.12 × dataCoverage
qualityFactor  = verified ? 1.0 : demo ? 0.94 : 0.85
confidence     = clamp(round(fitScore × qualityFactor × coverageFactor), 5, 98)
```

Labels: High ≥ 85, Medium ≥ 70, Low < 70.

**Worked example (sample profile, H&M Everyday Regular Fit Tee, no feedback):**

- Target chest = 90 + 13 = 103 cm → garment M chest 104 cm → difference +1 cm → match 99.6% → 100%
- Target shoulder = 42 + 2.5 = 44.5 cm → garment M shoulder 44.5 cm → difference 0 → 100%
- Target length = 167 × 0.405 + 0.5 = 68.1 cm → garment M length 69 cm → difference +0.9 cm → 99.1% → 99%
- Fit score = 0.45×99.6 + 0.25×100 + 0.30×99.1 = 99.5
- Confidence = 99.5 × 0.94 × 1.0 = 93.5 → **94%** → recommended **M**, alternative S.

### 5.7 Selection and notes

- Sort by fit score descending.
- If the top two scores differ by less than 0.05, tie-break toward extra room for `relaxed`/`oversized` preferences; otherwise toward the smaller size.
- Second-best is `alternativeSize`.
- If `best − second < 3`, `betweenSizes = true` and a clear note is generated.
- If fewer than 2 usable sizes, `alternativeSize` is `null`.
- If no relevant chart sizes or no relevant profile dimensions exist, return `{ available: false, reason }`. Never fabricate.

### 5.8 Result shape

`SizeRecommendation` contains `recommendedSize`, `alternativeSize`, `confidence`, `confidenceLabel`, `fitScore`, `isEstimate`, `dataLabel`, `verificationStatus`, `measurementSource`, `explanation`, `betweenSizes`, `sizeNote`, `comparisons[]`, `evaluations[]` (every size for inspection), `memory`, `missingMeasurements[]`, `dataCoverage`.

`explanation` is assembled from the same comparison statuses, memory reasons, missing measurements and data label. It is not generated by an LLM.

---

## 6. Fit Memory

Source: `getMemoryAdjustments(product, fitMemory)` in `src/lib/engine.ts`.

### 6.1 Relevance and weights

- Different garment group (trousers feedback for a top, or the reverse): ignored.
- Same category: weight `1.0`.
- Same group, different category: weight `0.35`.
- Same fit type as the product: multiply by `1.15`.

### 6.2 Feedback deltas (before weights)

| Product group | Feedback | Target shift |
| --- | --- | ---: |
| Tops | chest too tight / too loose | +3.5 / −3.0 cm |
| Tops | shoulders too tight / too loose | +1.5 / −1.5 cm |
| Tops | length too short / too long | +2.5 / −2.0 cm |
| Bottoms | waist too tight / too loose | +2.5 / −2.0 cm |
| Bottoms | length (inseam) too short / too long | +2.5 / −2.0 cm |

`perfect` responses add no shift.

### 6.3 Caps

| Dimension | Max absolute adjustment |
| --- | ---: |
| chest | 6 cm |
| shoulder | 2.5 cm |
| length | 4 cm |
| waist | 4 cm |
| hip | 4 cm |
| inseam | 4 cm |

Sums are rounded to 0.1 cm. Each nonzero dimension produces a plain-language reason and is returned in `memory.byDimension` and `memory.reasons`. The UI shows them on product pages and in the dashboard.

**Seed example:** the sample Fit Memory entry for the H&M tee (same category, same fit type, chest too tight, length too short) has weight `1.15`:

- Chest: +3.5 × 1.15 = +4.025 → **+4.0 cm**
- Length: +2.5 × 1.15 = +2.875 → **+2.9 cm**

With those targets, H&M tee M no longer wins; **L at 92%** becomes the closest match. Body measurements remain 90 / 76 / 42 cm. This is asserted in `scripts/verify-engine.ts`.

### 6.4 What Fit Memory never does

- It never edits `FitProfile` measurements.
- It never infers missing measurements.
- It never trains a shared model across users.
- It does not apply to a different garment group.

---

## 7. Size Translator

Source: `src/lib/translator.ts`.

Given source brand, target brand, category and source size:

1. Look up the source brand's **demo base garment chart** for the category and size (regular-fit base, before product fit offsets).
2. For every target brand size label in that category, compare the same relevant dimensions:
   - `compatibility = weighted mean of 100 × exp(−0.5 × (delta / sigmaT)²)`
   - sigmaT: chest 5, shoulder 3, length 4, waist 4, hip 5, inseam 3 cm
   - weights: chest 0.40, shoulder 0.25, length 0.35; waist 0.40, hip 0.30, inseam 0.30
3. Pick the highest score as the estimated equivalent and the next as an alternative.
4. Verdict: close ≥ 92, approximate ≥ 80, loose below 80.
5. Return the source spec, chosen target spec, per-dimension differences, all candidate scores and fixed caveat copy that labels are not universal.

Default check: H&M M (chest 104, shoulder 44.5, length 69) → Zara M (chest 102, shoulder 43.9, length 70.2) = **95%**, labelled “Close equivalent” with visible differences. The UI says “estimated equivalent” in the headline.

Limitations: this compares base regular-fit labels only. Product-level fit types are handled by the engine on product pages. The chart across brands uses the same base charts and highlights source and target bars.

---

## 8. Reverse Fit Finder

Source: `src/lib/search.ts`.

### 8.1 Query parsing

`parseFitQuery(query, baseFilters)` is a transparent rule-based parser. It recognises:

- **Budget:** “under / below / less than / max / up to / budget” + optional ₹/Rs/INR + number (supports `k`). Clamped to 299–5000.
- **Shoulder detail:** relaxed, structured, regular, dropped + “shoulder(s)”.
- **Length detail:** regular, cropped, longline, long + “length”.
- **Colour family:** black, white, blue/indigo/denim blue, beige/sand/oat/stone/cream/natural/khaki, grey/heather.
- **Material family:** denim, fleece, linen blend, twill/chino, cotton.
- **Category:** t-shirt/tee, hoodie/sweatshirt, jeans, shirt, trousers/pants/chinos.
- **Fit type:** oversized/baggy, relaxed, slim/skinny, regular. Shoulder and length phrases are removed first so “relaxed shoulder” does not become a relaxed fit filter.
- **Brand:** ten demo brand names and aliases.
- **Size availability:** “size” + XS–XXL or 28–38.

The parser returns `{ filters, detected, ignoredText }`. The UI displays the `detected` list as “Understood as” chips. If a non-empty sentence yields no structured filters, the UI says so rather than pretending to understand it. Unknown materials or colours are not guessed.

### 8.2 Filtering

`applyFilters` checks brand, category, colour family, fit type, max price, size availability, material family, shoulder detail (tops only) and length detail.

### 8.3 Ranking

`rankProductsByFit` runs the engine for each matching product with the active profile and Fit Memory. Results are sorted by recommendation confidence (unavailable/unprofiled results last), then price ascending.

Example query result: **“Find black oversized T-shirts with a relaxed shoulder fit and regular length”** resolves to:

- `nike-club-oversized-tee`
- `snitch-drop-shoulder-tee`
- `bewakoof-oversized-tee`

All three are black, oversized, relaxed shoulder and regular length in the demo catalog. H&M's oversized hoodie/tee uses a dropped shoulder, so it is correctly excluded from the relaxed-shoulder query.

---

## 9. Client state and local persistence

Source: `src/components/providers/FitverseProvider.tsx`.

```ts
type WorkspaceMode = "personal" | "demo";

interface Workspace {
  profile: FitProfile | null;
  savedProductIds: string[];
  fitMemory: FitMemoryEntry[];
  recentRecommendations: RecentRecommendation[];
}
```

Storage keys:

- `fitverse:v1:personal`
- `fitverse:v1:demo`
- `fitverse:v1:mode`

Behaviour:

- The provider hydrates from `localStorage` in an effect, validates the profile shape defensively and then persists changes in one effect.
- Demo mode uses a separate workspace seeded from `src/data/demo.ts`. Resetting the demo restores those seeds.
- Saving a new or edited passport writes to the personal workspace and switches to personal mode. When demo values were pre-filled, the form tells the user this before saving.
- Adding, editing or deleting feedback updates the active workspace and immediately recomputes any mounted recommendation.
- Product pages record recommendations automatically (deduplicated by product, capped at eight).
- Export creates a JSON blob client-side. Delete-all clears the personal workspace (no profile, saved products, feedback or recent matches), restores the demo seed and resets mode; the persistence effect then writes this clean state back to local storage.
- If storage is blocked, the app continues in memory for the session.

There is no server sync in local mode.

---

## 10. API contract

### Local Next.js routes

| Route | Method | Request | Response |
| --- | --- | --- | --- |
| `/api/health` | GET | — | service info, counts, timestamp |
| `/api/recommend` | POST | `{ profile, productId, fitMemory? }` | `{ ok, data: SizeRecommendationResult }` |
| `/api/translate` | POST | `{ sourceBrandId, targetBrandId, category, size }` | `{ ok, data: SizeTranslation }` |
| `/api/discover` | POST | `{ query?, filters?, profile?, fitMemory? }` | `{ ok, query, filters, detected, count, results[] }` |

Zod validates requests. Errors return `{ ok: false, error, issues? }` with 400/404/422 status. The recommend and discover profile inputs are normalised with a synthetic `id: "api-request"` and current `updatedAt`, because stateless local API calls have no account.

### AWS Lambda routes (Cognito authorizer required)

| Route | Method | Identity | Notes |
| --- | --- | --- | --- |
| `/profile` | GET | `claims.sub` | Read own profile |
| `/profile` | PUT | `claims.sub` | Validate with `fitProfileSchema`, store nested profile |
| `/profile` | DELETE | `claims.sub` | Delete own profile and batch-delete own feedback |
| `/feedback` | GET | `claims.sub` | List own Fit Memory entries |
| `/feedback` | POST | `claims.sub` | Validate product + feedback, write own entry |
| `/feedback/{feedbackId}` | DELETE | `claims.sub` | Conditional delete scoped to own `userId` |
| `/recommend` | POST | `claims.sub` | Read own profile + feedback, engine result |
| `/translate` | POST | any valid token | Base chart translation, no personal data |
| `/discover` | POST | `claims.sub` | Load own profile + feedback, scan products, rank |

There are no routes that accept a `userId` from the request body. Ownership always comes from verified JWT claims. Errors do not reveal whether another user's record exists.

---

## 11. AWS data model

### `fitverse-profiles`
- PK: `userId` (Cognito `sub`)
- Item: `{ userId, profile: FitProfileInput, updatedAt, isSample }`
- SSE enabled, PITR enabled, `DeletionPolicy: Retain`

### `fitverse-products`
- PK: `productId`
- Item: `Product` fields plus `productId`, `entityType`, `seededAt`; optional future `verifiedChartId`, `imageUrl`, `catalogMaintenanceAt`, `maintenanceFlag`
- Seeded from `src/data/products.ts` by `scripts/seed-aws.ts`
- Demo records keep `verificationStatus: "demo"` and a demo measurement source

### `fitverse-feedback`
- PK: `userId`, SK: `feedbackId`
- Item: `FitMemoryEntry` fields plus `userId`, `feedbackId`
- SSE enabled, PITR enabled, `DeletionPolicy: Retain`

### `fitverse-product-images-<account>-<region>` (S3)
- Public access fully blocked, AES256 default encryption, versioning enabled
- Intended object keys follow `products/<product-id>.webp` (`imageKey`)

---

## 12. EventBridge catalog maintenance

`aws/lambda/maintenance/index.mjs` runs on the SAM Schedule event (`rate(1 day)`, rule name `fitverse-daily-catalog-integrity`).

- Scans product metadata in pages.
- Sets `catalogMaintenanceAt`.
- If a product claims `verificationStatus: "verified"` but has no `verifiedChartId`, or its `measurementSource` looks like demo/sample data, it demotes the product to `pending`, records `maintenanceFlag: "missing_verified_chart_evidence"`, and removes `verifiedChartId`.
- It never promotes data, never touches measurements and never changes prices.
- Logs a JSON summary `{ checked, corrected, checkedAt }` to CloudWatch Logs.

This implements the trust rule: demo data can never become verified by accident or neglect.

---

## 13. Adding verified brand charts

No engine or UI code change is required for the calculation itself.

1. Obtain a chart with a clear source, date and verification evidence. Record `verifiedChartId` and `verifiedBy`.
2. Add or load the product with:
   - `sizeChart` using the existing dimension keys and cm units
   - `measurementSource` set to the real source (do not include “demo” or “sample”)
   - `verificationStatus: "verified"`
   - `verifiedChartId: "<evidence id>"`
3. Local mode: add the record to the catalog data source (or a future verified JSON dataset loaded alongside `PRODUCTS`).
4. AWS mode: write the item to `fitverse-products` and keep the evidence record in your data governance system.
5. The engine automatically switches the data-quality factor to 1.0 and the label to “Verified garment measurements”. The maintenance function checks that evidence exists.

Until then, all records are demo and are labelled as estimates in every interface.

---

## 14. Security and privacy analysis

| Risk | Local demo control | AWS path control |
| --- | --- | --- |
| Unauthorised profile read | No server-side profile store; data is in the user's browser | Cognito authorizer; Lambda keys all reads by `claims.sub` |
| IDOR on feedback | N/A locally | `feedbackId` delete conditioned on owner `userId`; no client-supplied `userId` |
| Stored data exposure | Browser profile only; delete/export controls; no analytics | DynamoDB SSE, PITR; S3 public access block + AES256; TLS via API Gateway/Amplify |
| Secret leakage | No AWS SDK or secrets in client code | IAM execution roles only; no credentials in env files or frontend bundles |
| Over-collection | Only measurements, fit preference, saves, feedback | Same fields; no name/email in profile table; Cognito handles email |
| Malicious input | Zod bounds and enums; React escaping; no HTML injection | Zod validation in Lambda; body size limited by API Gateway; errors sanitised |
| Catalog trust | All demo labels visible | Daily EventBridge job demotes unverified “verified” records |
| CORS | N/A | Template currently allows `*` for demo; restrict to the Amplify domain before production |

Notes:

- Auth tokens are not yet used by the Next.js frontend because Cognito is not wired. Anyone extending the demo must add that integration before treating the AWS API as production-ready.
- Rate limiting/WAF, audit trails and per-user deletion SLAs are production concerns not included in the prototype.
- Body data is not sent to any third-party service. External requests are limited to loading the Satoshi and Instrument Serif web fonts from Fontshare and Google Fonts.

---

## 15. Key trade-offs

- **Rule-based parser instead of an LLM.** Predictable, free, testable and explainable. It handles the demo vocabulary and reports when it cannot interpret a sentence. A future version could use an LLM only to produce structured filters, with the same deterministic validation and engine.
- **Local storage instead of server DB for the demo.** Makes judge access instant and privacy story concrete. The cost is no cross-device sync, which the AWS stack addresses.
- **Height-based length target.** Avoids asking for a torso measurement while giving length a meaningful role. It is explicitly documented and never presented as a measured body value.
- **Demo data-quality factor (0.94).** Keeps demo recommendations useful while making confidence visibly lower than a verified chart would produce.
- **Separate demo and personal workspaces.** Judges can explore freely without polluting their own passport; saving a pre-filled demo passport clearly switches to personal mode.
- **Vector product artwork instead of stock photos.** Avoids implying official product imagery or misrepresenting colours. `imageKey` keeps the S3 path ready.

---

## 16. Scaling path

1. Wire Cognito sign-in and API Gateway into the frontend; replace the localStorage adapter with an API repository while keeping the provider interface.
2. Replace full-table product scans in `/discover` with a search index or DynamoDB GSIs by category/brand; the in-memory ranking function already accepts a product array.
3. Add authenticated profile/feedback write-through, optimistic updates and conflict handling.
4. Add AWS WAF, restricted CORS, request throttling and CloudWatch alarms.
5. Add a verified chart ingestion workflow with evidence and reviewer sign-off.
6. Add end-to-end browser tests for the main flows and contract tests for the Lambda handler.
