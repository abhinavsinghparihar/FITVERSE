# FITVERSE Demo Script

Use this for a live pitch, a recorded demo video, or a judge walkthrough. Target length for the main video: **3 minutes**.

---

## 30-second elevator pitch

> "Every brand sizes clothes differently. A medium at one brand can be a small or large at another, and even inside one brand, a slim tee and an oversized hoodie are not the same fit. FITVERSE fixes this with one private Fit Passport: your measurements and preferred fit. Our deterministic size engine compares you with each garment's actual measurements, explains every match, translates labels between brands, and learns from post-purchase feedback through Fit Memory. You create your body profile once — then every brand gets the right fit. All data in this demo is clearly labelled sample data."

---

## Before you record or present

1. Run `npm install` and `npm run dev`.
2. Open `http://localhost:3000` in a fresh browser profile or clear site data for the demo.
3. Visit `/demo` once so the sample workspace is seeded. You should see "Demo mode active".
4. Check these numbers before recording:
   - Hero fit map and "no Fit Memory" checks (sample passport, empty feedback): H&M Everyday Regular Fit Tee **M, 94%** (alternative S); Zara Essential Slim Fit Tee **L, 91%**; Nike Sportswear Club Oversized Tee **S, 76%**.
   - In the sample workspace with the seeded sample feedback (chest too tight, length too short): H&M tee moves to **L, 92%**; Zara slim tee moves to **XL, 91%**; Nike oversized tee moves to **S, 84%**.
   - Adding a second H&M tee feedback entry (chest too loose, shoulders perfect, length perfect) moves it from **L, 92%** to **M, 93%**. Deleting that entry returns it to **L, 92%**.
   - Size Translator, H&M M → Zara M: **95% label compatibility**, chest −2 cm, shoulder −0.6 cm, length +1.2 cm.
   - Reverse Fit Finder example query returns **3 products**: Snitch Oversized Drop-Shoulder Tee, Bewakoof Oversized Cotton Tee, Nike Sportswear Club Oversized Tee.
5. Close extra tabs. Use a desktop viewport at 1440px for recording, or a phone for a responsive shot.

### Sample profile used in the demo

167 cm height · 60 kg weight · 90 cm chest · 76 cm waist · 42 cm shoulder width · **Regular** fit. Hip and inseam are deliberately missing, which demonstrates honest missing-data handling on bottoms.

---

## Main 3-minute video script

### 0:00 – 0:20 · The problem

**On screen:** Landing page hero (`/`), slow scroll from the headline to the live fit map. Let the category tabs change from T-Shirts to Shirts to Jeans.

**Narration:**
> "This is the sizing problem. You are not one letter. A 90-centimetre chest with a regular-fit preference lands in M at H&M, L at Zara's slim tee, and S in Nike's oversized tee. Different labels, same body. Shoppers guess, order two sizes, and send one back."

**Proof to point at:** The hero fit map computes these sizes live from the sample passport with no Fit Memory yet. Later, in the sample workspace, Fit Memory shifts these same products — so the difference is visible and honest.

---

### 0:20 – 0:45 · The Fit Passport

**On screen:** Click **Create My Fit Passport**. Show the three-step form at `/passport`. Toggle **cm / inches**. Click **Tops first** to show that bottoms measurements disappear. Switch back to **Everything**.

**Narration:**
> "FITVERSE starts with one Fit Passport. Height and weight, then only the measurements that matter for what you want to fit. Tops ask for chest and shoulder width. Bottoms ask for waist, with optional hip and inseam. You choose slim, regular, relaxed or oversized. Centimetres or inches — one click. And weight is stored for reference only; we never use it to guess your size."

**Optional 3-second beat:** Type an impossible height like `20` and click Continue to show the inline validation message. Correct it before moving on.

---

### 0:45 – 1:15 · One profile, many labels

**On screen:** Scroll to the "Same you. Different labels." section. Toggle the table between T-Shirts, Shirts and Jeans. Point at the changing sizes and confidence.

**Narration:**
> "Here is the core idea in one view. The same passport, compared with ten brands through their actual garment measurements. Each row gets a recommended size, an alternative and a confidence score. Demo data carries a lower confidence and is labelled a demo estimate. And when hip or inseam are missing, bottoms use a waist-led estimate and say so instead of pretending."

Then click **Open the Size Translator** or go to `/compare`.

---

### 1:15 – 1:45 · Size Translator

**On screen:** `/compare` with the default **H&M, T-Shirts, M → Zara**. Point at the headline, the 95% badge, the three difference cards, then the Recharts chart across brands.

**Narration:**
> "Suppose you know you wear an H&M medium. The Size Translator compares H&M's base measurements with every Zara size. Zara medium is the closest equivalent at 95% label compatibility — but look at the differences: Zara's chest is two centimetres smaller and its length is 1.2 centimetres longer. Same letter, different garment. Labels are not universal, so we always show the numbers behind the equivalent."

---

### 1:45 – 2:15 · Product-level recommendation and Fit Memory

**On screen:** Open the sample dashboard briefly (`/dashboard`), point at the sample passport and the seeded Fit Memory entry. Then click through to the **H&M Everyday Regular Fit Tee** product page (`/products/hm-everyday-tee`).

**Narration:**
> "This is the innovation: Fit Memory. Our sample buyer logged one piece of feedback on this H&M tee: the chest ran tight and the length ran short. The engine converted that into a four-centimetre chest adjustment and a 2.9-centimetre length adjustment. The recommendation moved from M at 94% to L at 92% — and FITVERSE explains exactly why. Crucially, the body measurements did not change. Only the fit target did."

**On screen:** On the product page, click **S** and **M** size pills to show the score changing. Then click **Add sample fit feedback**, keep size **L**, pick **Chest: Too loose**, **Shoulders: Perfect**, **Length: Perfect**, and save.

**Narration:**
> "I can add another feedback entry right here. Say the chest now feels too loose. Save it — the recommendation recalculates immediately and moves back to M at 93%. In the dashboard I can edit or delete any entry. Feedback is capped so one purchase never takes over the profile."

---

### 2:15 – 2:35 · Reverse Fit Finder

**On screen:** Open `/discover`. Click the first example chip: **"Find black oversized T-shirts with a relaxed shoulder fit and regular length"**. Point at the "Understood as" chips and the three results.

**Narration:**
> "The Reverse Fit Finder starts from what you want, not from a product list. That sentence becomes five transparent filters: black, oversized, T-shirts, relaxed shoulder, regular length. Three demo products match. They are ranked by your personal fit confidence — and if you clear the query, every product can be browsed and filtered by brand, colour, price, material, size availability, shoulder and length."

---

### 2:35 – 2:55 · Privacy and technology

**On screen:** Open `/privacy` or return to the dashboard privacy card. Show briefly: **Export my data**, **Delete all local data**, and the sample workspace banner. Optionally cut to a simple architecture slide or the README AWS section.

**Narration:**
> "In this local demo, every measurement and feedback entry stays in the browser. You can export it as JSON or delete it completely. The engine is deterministic TypeScript with no black-box model. For production, the repository includes an AWS SAM stack: Cognito handles sign-in, API Gateway authorises requests, Lambda runs this same engine, DynamoDB stores per-user profiles and feedback, S3 holds product images, and an EventBridge schedule checks catalog integrity every day. That cloud stack is prepared, not deployed in this demo — and we say so."

---

### 2:55 – 3:00 · Close

**On screen:** Return to the landing page hero or the final call-to-action. Hold on **"Your Body. Your Fit. Every Brand."**

**Narration:**
> "FITVERSE: your body, your fit, every brand. Create the passport once, and stop guessing."

---

## 60-second short version

| Time | On screen | Say |
| --- | --- | --- |
| 0:00–0:12 | Landing hero fit map (sample passport, no Fit Memory yet) | "Same passport: M at H&M, L at Zara's slim tee, S at Nike's oversized tee. Labels lie; measurements don't." |
| 0:12–0:25 | `/compare` | "The Size Translator shows H&M M is closest to Zara M at 95%, but the chest is 2 cm smaller and the length 1.2 cm longer." |
| 0:25–0:42 | `/products/hm-everyday-tee` | "Here's Fit Memory. One feedback entry moved this tee from M at 94% to L at 92%. The body measurements never changed — only the fit target." |
| 0:42–0:52 | `/discover` with example query | "Reverse Fit Finder turns a plain sentence into five filters and three ranked matches." |
| 0:52–1:00 | `/privacy` or dashboard privacy card | "Local-first privacy with export and delete. Deterministic engine. An AWS path with Cognito, Lambda, DynamoDB and EventBridge is ready. Demo data is always labelled." |

---

## Click-by-click judge path (no video)

1. `/` → scroll through the hero fit map and "Same you. Different labels." table.
2. `/demo` → confirm "Demo mode active" and the sample passport strip.
3. Click **Open sample dashboard**.
4. On `/dashboard`, point out:
   - Fit Passport (sample badge, completeness 71%, missing hip/inseam note)
   - Recent recommendations
   - Fit Memory sample entry
   - Saved products and the all-category brand table
5. Click the H&M tee link inside Fit Memory (or open `/products/hm-everyday-tee`).
6. On the product page, show the L/92% recommendation, the memory callout (+4 cm chest, +2.9 cm length, body unchanged), and inspect S, M and L.
7. Click **Add sample fit feedback**, choose a size, answer chest/shoulders/length, save. Watch the recommendation recalculate.
8. Return to `/dashboard#fit-memory`. Edit the new entry's chest answer, save, then delete it (confirm browser dialog). Show the recommendation returning to its previous value.
9. `/discover` → click the first example query. Count 3 results.
10. `/compare` → default H&M M → Zara M. Change category to Jeans and source size to 30 to see the waist-led comparison and chart update.
11. `/passport` → try validation, unit toggle, and category focus.
12. `/privacy` → close on local-first controls and the prepared AWS path.

---

## Answers to likely judge questions

**"Is this just an LLM wrapper?"**
No. The engine is deterministic TypeScript: targets from body + ease + memory, Gaussian closeness per dimension, fixed weights, safety floors, explicit confidence factors. The explanation is assembled from the same numbers. The natural-language finder is a rule-based parser that reports what it understood.

**"Are these real brand sizes?"**
No, and we never claim they are. Every product and chart is labelled sample demo data. The architecture lets verified charts be added later with a `verifiedChartId`; the daily AWS job demotes any record that claims verification without evidence.

**"What if two users give different feedback on the same product?"**
Fit Memory is personal. Each user's feedback adjusts only their own future targets. Nothing is trained across users.

**"What about people outside the demo's size range?"**
The engine returns size matches only from available garment dimensions and confidence reflects missing data. If a product has no measurements, it returns "recommendation unavailable". It does not fabricate a size. A production catalog needs inclusive size runs per brand.

**"How do you make money?"**
The prototype does not implement monetisation. The natural paths are a free Fit Passport with premium fit features, a plug-in size widget/API for fashion retailers, or affiliate commerce. Keep the core Fit Passport free and private.

**"Why AWS and not just a database?"**
The workload is bursty, per-user, and latency-sensitive, which fits serverless. Cognito gives managed auth, Lambda runs the deterministic engine, DynamoDB stores per-user records with predictable keys, API Gateway centralises authorisation and throttling, S3 holds private product images, EventBridge runs scheduled catalog hygiene, and Amplify hosts the Next.js frontend. The modular local adapters mean no vendor lock-in inside the engine.

**"What is not finished?"**
Cognito sign-in and API Gateway calls are not wired into the Next.js UI. The AWS stack is deployed only by the user following the guide, and we do not claim it has been tested against a live account here. Catalog data is demo only. Real product photography is not included; garment visuals are original vector artwork.

---

## Fallback plan if something fails live

- **Fonts fail to load:** layout falls back to system fonts; functionality is unaffected.
- **Browser storage blocked:** app still works in memory; reload resets state. Use a normal window for the demo.
- **A route looks stale:** run `npm run build && npm run start`, or clear site data and visit `/demo` again to reseed.
- **Chart library fails:** the comparison headline, verdict, compatibility score and difference cards use no chart library; only the bar chart is Recharts. Skip the chart and keep narrating.
- **AWS question:** show `infra/template.yaml`, `dist/lambda/index.mjs` build output and `docs/AWS_DEPLOYMENT.md`; state clearly that the local demo is what is running and the cloud stack is prepared.

---

## Evidence expected during rehearsal

- `npm run typecheck` exits 0.
- `npm run verify:engine` prints "All engine checks passed."
- `npm run build` exits 0.
- `npm run build:lambda` creates `dist/lambda/index.mjs`.
- The eight flows above work with no dead buttons.
