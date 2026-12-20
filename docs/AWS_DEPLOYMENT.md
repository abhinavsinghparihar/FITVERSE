> **Update:** the v2 (Men/Women/Kids/Unisex) backend and frontend wiring are described in `docs/AWS_DEPLOYMENT_V2.md`. This older guide covers the original v1 stack and remains valid for those routes.

# FITVERSE AWS Deployment Guide

> **Read this first — current status.**  
> The AWS stack is **prepared, not deployed**. No AWS account credentials were available while this repository was built. The Lambda bundle builds successfully (`npm run build:lambda`), and the infrastructure is written as an AWS SAM template. It has **not** been exercised against a live AWS account, and the Next.js UI does **not** call API Gateway or sign users in with Cognito yet. The local-first mode is the functioning demo. Follow this guide to deploy the backend and then complete the frontend wiring described in section 8.

---

## 1. Target architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│  AWS Amplify Hosting — Next.js 15 app                                │
│  (local-first demo works as-is; Cognito/API wiring is a manual step) │
└──────────────────────────────────────────────────────────────────────┘
                     │  Authorization: Bearer <Cognito ID token>
                     ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Amazon API Gateway (REST, stage: prod)                              │
│  Authorizer: Cognito User Pool (fitverse-users)                      │
│  Routes: /recommend /translate /discover /profile /feedback          │
└──────────────────────────────────────────────────────────────────────┘
                     │  Lambda proxy integration
                     ▼
┌──────────────────────────────────────────────────────────────────────┐
│  AWS Lambda — fitverse-fit-engine (Node.js 20, arm64, 512 MB)        │
│  Code: dist/lambda/index.mjs (bundled from src/aws/lambda/handler.ts)│
│  Routes enforce ownership from verified JWT claims.sub               │
└───────────────┬──────────────────────┬───────────────────────────────┘
                │                      │
                ▼                      ▼
┌───────────────────────────┐  ┌──────────────────────────────────────┐
│ DynamoDB                  │  │ Amazon S3                            │
│  fitverse-profiles        │  │  fitverse-product-images-<acct>-<reg>│
│  fitverse-products        │  │  private, encrypted, versioned       │
│  fitverse-feedback        │  └──────────────────────────────────────┘
└───────────────────────────┘
                ▲
                │ reads products, writes maintenance metadata
┌───────────────┴──────────────────────────────────────────────────────┐
│  Amazon EventBridge (rate 1 day) → Lambda fitverse-catalog-maintenance│
└──────────────────────────────────────────────────────────────────────┘
```

Services used and why:

| Service | Role in FITVERSE |
| --- | --- |
| **AWS Amplify Hosting** | Hosts the Next.js app. `amplify.yml` is included. |
| **Amazon Cognito** | User pool `fitverse-users` and public app client. API Gateway uses a user-pool authorizer. |
| **Amazon API Gateway** | REST API `fitverse-api`, stage `prod`, CORS enabled, Cognito auth by default. |
| **AWS Lambda (fit engine)** | Deterministic size engine, translator, finder and per-user profile/feedback CRUD. |
| **AWS Lambda (maintenance)** | Daily catalog integrity check from EventBridge. |
| **Amazon DynamoDB** | Profiles (PK `userId`), feedback (PK `userId`, SK `feedbackId`), products (PK `productId`). On-demand, SSE, PITR. |
| **Amazon S3** | Private, encrypted, versioned bucket for future product images. |
| **Amazon EventBridge** | Daily schedule for catalog maintenance, created by the SAM `Schedule` event. |

---

## 2. Prerequisites

- An AWS account and credentials with permission to create IAM roles, Lambda, API Gateway, Cognito, DynamoDB, S3 and EventBridge resources. For example, `aws sts get-caller-identity` should succeed.
- AWS CLI v2.
- AWS SAM CLI (`sam --version`).
- Node.js 20 or newer and npm.
- Docker is **not** required for `sam deploy`; it is only needed if you choose `sam local invoke`.

Set a default region for the commands below:

```bash
export AWS_REGION=ap-south-1
export AWS_DEFAULT_REGION=ap-south-1
```

---

## 3. Build and validate

From the repository root:

```bash
npm ci
npm run typecheck
npm run verify:engine
npm run build:lambda
sam validate -t infra/template.yaml
```

`npm run build:lambda` creates `dist/lambda/index.mjs` using esbuild. The Lambda handler bundles Zod and the FITVERSE engine modules, and keeps `@aws-sdk/*` external because those packages are provided by the Node.js 20 Lambda runtime.

`infra/template.yaml` uses these relative code locations:

- `FitEngineFunction`: `../dist/lambda` (relative to `infra/` → `dist/lambda`)
- `MaintenanceFunction`: `../aws/lambda/maintenance` (relative to `infra/` → `aws/lambda/maintenance`)

If `sam validate` reports missing code paths, run `npm run build:lambda` first and check that you are using `-t infra/template.yaml` from the repository root.

---

## 4. Deploy the backend

```bash
sam deploy \
  --template-file infra/template.yaml \
  --stack-name fitverse \
  --guided \
  --capabilities CAPABILITY_IAM
```

Recommended answers during the guided flow:

| Prompt | Suggested value |
| --- | --- |
| Stack name | `fitverse` |
| AWS region | your chosen region (for example `ap-south-1`) |
| Confirm changes before deploy | `Y` |
| Allow SAM CLI IAM role creation | `Y` (needed for Lambda execution roles) |
| Create/use a managed S3 bucket for artifacts | `Y` / accept default |
| Save arguments to `samconfig.toml` | optional |

Write the outputs down:

```bash
aws cloudformation describe-stacks \
  --stack-name fitverse \
  --query "Stacks[0].Outputs" \
  --output table
```

You should see:

- `ApiUrl` — `https://<api-id>.execute-api.<region>.amazonaws.com/prod`
- `UserPoolId`
- `UserPoolClientId`
- `ProductsTableName` — `fitverse-products`
- `ProfilesTableName` — `fitverse-profiles`
- `FeedbackTableName` — `fitverse-feedback`
- `ProductImagesBucketName`

### What gets created

- 1 Cognito user pool + 1 public app client (no client secret)
- 1 API Gateway REST API with a Cognito authorizer and CORS enabled
- 1 engine Lambda with 9 routes
- 1 maintenance Lambda with a daily EventBridge schedule named `fitverse-daily-catalog-integrity`
- 3 DynamoDB tables with encryption at rest and point-in-time recovery
- 1 private S3 bucket with public access blocked, AES256 encryption and versioning

DynamoDB tables, the S3 bucket and their data have `DeletionPolicy: Retain`, so deleting the CloudFormation stack later leaves them behind on purpose.

---

## 5. Seed the demo catalogue

The seed script writes the same 50 clearly labelled demo products used by the local app into `fitverse-products`. No brand chart is promoted to verified.

```bash
AWS_REGION=ap-south-1 npx tsx scripts/seed-aws.ts
```

Expected output:

```
Seeding 50 demo products into fitverse-products (ap-south-1)...
Wrote 50 product records. Every record keeps verificationStatus="demo" and its demo measurement source.
```

For a smoke test account, also seed the sample Fit Passport under Cognito user id `demo-user`:

```bash
AWS_REGION=ap-south-1 SEED_DEMO_USER=1 npx tsx scripts/seed-aws.ts
```

The `demo-user` profile is for direct Lambda smoke testing only. Never create a real Cognito user with that sub in production.

The script defaults to table names `fitverse-products` and `fitverse-profiles`. Override them with environment variables if you changed the table names:

```bash
PRODUCTS_TABLE=my-products PROFILES_TABLE=my-profiles AWS_REGION=ap-south-1 npx tsx scripts/seed-aws.ts
```

---

## 6. Smoke-test the Lambda

### 6.1 Direct invoke (no Cognito token needed)

This bypasses API Gateway and the Cognito authorizer. The event file supplies `requestContext.authorizer.claims.sub = "demo-user"` so the handler behaves as if the seeded demo user called it. The function still uses its real IAM role and real DynamoDB tables.

```bash
aws lambda invoke \
  --function-name fitverse-fit-engine \
  --cli-binary-format raw-in-base64-out \
  --payload file://infra/events/recommend.json \
  /tmp/fitverse-recommend.json

cat /tmp/fitverse-recommend.json
```

Expected: a JSON response with `"ok":true` and a recommendation for `hm-everyday-tee` using the seeded sample profile. Because there is no seeded feedback for that user, it should recommend **M at 94%**. The response also contains `"isEstimate":true` and a demo label.

Run the finder event as well:

```bash
aws lambda invoke \
  --function-name fitverse-fit-engine \
  --cli-binary-format raw-in-base64-out \
  --payload file://infra/events/discover.json \
  /tmp/fitverse-discover.json

cat /tmp/fitverse-discover.json
```

Expected: `"count":3` for the three black oversized relaxed-shoulder T-shirts (Nike, Snitch, Bewakoof).

### 6.2 API Gateway with a Cognito token

All API Gateway routes use the Cognito user-pool authorizer by default. To call them you need a real user and an ID token.

1. Create a test user:

   ```bash
   USER_POOL_ID=<UserPoolId from outputs>
   CLIENT_ID=<UserPoolClientId from outputs>

   aws cognito-idp admin-create-user \
     --user-pool-id "$USER_POOL_ID" \
     --username tester@example.com \
     --user-attributes Name=email,Value=tester@example.com Name=email_verified,Value=true \
     --message-action SUPPRESS

   aws cognito-idp admin-set-user-password \
     --user-pool-id "$USER_POOL_ID" \
     --username tester@example.com \
     --password '<a-strong-password>' \
     --permanent
   ```

2. The app client enables `ALLOW_USER_SRP_AUTH` and `ALLOW_REFRESH_TOKEN_AUTH`. Sign in with an SRP-capable client (Amplify Auth when you wire the frontend, or a small `amazon-cognito-identity-js` script). Grab the `IdToken` from the session, not the access token.
3. Call the API:

   ```bash
   ID_TOKEN=<cognito-id-token>
   API_URL=<ApiUrl from outputs>

   curl -s -X PUT "$API_URL/profile" \
     -H "Authorization: Bearer $ID_TOKEN" \
     -H "Content-Type: application/json" \
     --data '{"profile":{"heightCm":167,"weightKg":60,"chestCm":90,"waistCm":76,"shoulderCm":42,"fitPreference":"regular","categoryFocus":"both"}}'

   curl -s -X POST "$API_URL/recommend" \
     -H "Authorization: Bearer $ID_TOKEN" \
     -H "Content-Type: application/json" \
     --data '{"productId":"hm-everyday-tee"}'

   curl -s -X POST "$API_URL/feedback" \
     -H "Authorization: Bearer $ID_TOKEN" \
     -H "Content-Type: application/json" \
     --data '{"productId":"hm-everyday-tee","purchasedSize":"M","feedback":{"chest":"too-tight","shoulders":"perfect","length":"too-short"}}'

   curl -s -X POST "$API_URL/recommend" \
     -H "Authorization: Bearer $ID_TOKEN" \
     -H "Content-Type: application/json" \
     --data '{"productId":"hm-everyday-tee"}'
   ```

   After adding that feedback, the recommendation should shift from M to L, because the same Fit Memory rules are bundled into the Lambda.

   ```bash
   curl -s -X POST "$API_URL/translate" \
     -H "Authorization: Bearer $ID_TOKEN" \
     -H "Content-Type: application/json" \
     --data '{"sourceBrandId":"hm","targetBrandId":"zara","category":"T-Shirts","size":"M"}'

   curl -s -X POST "$API_URL/discover" \
     -H "Authorization: Bearer $ID_TOKEN" \
     -H "Content-Type: application/json" \
     --data '{"query":"Find black oversized T-shirts with a relaxed shoulder fit and regular length"}'
   ```

   Request bodies never contain a `userId`. Ownership always comes from the token's `sub`.

### 6.3 Route reference

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| GET | `/profile` | — | Own Fit Passport (404 if none) |
| PUT | `/profile` | `{ "profile": { ...FitProfileInput } }` | Same Zod validation as the web form |
| DELETE | `/profile` | — | Deletes own profile and all own feedback |
| GET | `/feedback` | — | Own Fit Memory entries |
| POST | `/feedback` | `{ "productId", "purchasedSize"?, "feedback" }` | Product must exist; validates feedback enums |
| DELETE | `/feedback/{feedbackId}` | — | Conditional delete scoped to own `userId` |
| POST | `/recommend` | `{ "productId" }` | Requires a stored profile |
| POST | `/translate` | `{ "sourceBrandId", "targetBrandId", "category", "size" }` | No personal data used |
| POST | `/discover` | `{ "query": "..." }` | Scans the demo product table, ranks by fit confidence |

All routes return JSON. Typical errors: `400` invalid input, `401` missing/invalid token, `404` not found for this account, `422` translation unavailable or profile missing, `500` sanitised server error.

---

## 7. EventBridge maintenance

The SAM `Schedule` event creates an EventBridge rule named `fitverse-daily-catalog-integrity` with `rate(1 day)`. Confirm it exists:

```bash
aws events list-rules --name-prefix fitverse-daily
```

You can run the maintenance job immediately:

```bash
aws lambda invoke \
  --function-name fitverse-catalog-maintenance \
  --cli-binary-format raw-in-base64-out \
  --payload '{}' \
  /tmp/fitverse-maintenance.json

cat /tmp/fitverse-maintenance.json
```

Expected summary: `{ "ok": true, "checked": 50, "corrected": 0, "checkedAt": "..." }`.

What it does:

- Scans `fitverse-products` in pages.
- Writes `catalogMaintenanceAt` on each reviewed item.
- If an item claims `verificationStatus: "verified"` but has no `verifiedChartId`, or its `measurementSource` still looks like demo/sample data, it sets `verificationStatus: "pending"`, adds `maintenanceFlag: "missing_verified_chart_evidence"` and removes `verifiedChartId`.
- It never promotes a record to verified and never edits measurements.

Logs are in CloudWatch Logs under `/aws/lambda/fitverse-fit-engine` and `/aws/lambda/fitverse-catalog-maintenance`.

---

## 8. Deploy the frontend with AWS Amplify Hosting

1. Push this repository to GitHub, GitLab or Bitbucket.
2. In the AWS Amplify console, choose **Host a web app** / **New app → Host web app**, connect the repository and branch.
3. Amplify detects Next.js. Keep the build spec from [`amplify.yml`](../amplify.yml) in the repository root:

   ```yaml
   version: 1
   frontend:
     phases:
       preBuild:
         commands:
           - npm ci
       build:
         commands:
           - npm run build
     artifacts:
       baseDirectory: .next
       files:
         - "**/*"
     cache:
       paths:
         - node_modules/**/*
         - .next/cache/**/*
   ```

4. Deploy. Amplify gives you an `https://<branch>.<id>.amplifyapp.com` URL.
5. No frontend environment variables are required for the **local-first demo**, because it uses browser storage and runs the engine inside Next.js. The demo will work on Amplify exactly as it does locally.

### 8.1 What is still required to use the AWS backend from the UI

This repository intentionally does **not** pretend the frontend is already cloud-connected. To complete it:

1. **Cognito auth:**
   - Add your Amplify URL to the app client's allowed callback and sign-out URLs, and enable an OAuth flow/hosted UI or use Amplify Auth with `USER_SRP_AUTH`.
   - Add `aws-amplify` and configure it with `UserPoolId`, `UserPoolClientId` and region. Build a sign-in/sign-up screen and a session provider. Do not use `ALLOW_USER_PASSWORD_AUTH` in production; SRP is the safer default.
2. **Authenticated fetch:** obtain the Cognito ID token from the session and send it as `Authorization: Bearer <IdToken>` to `ApiUrl`. Do not put tokens or AWS credentials in source files or `NEXT_PUBLIC_*` variables.
3. **Repository adapter:** replace the local-storage calls in `FitverseProvider` with calls to:
   - `PUT /profile` on passport save
   - `POST /feedback` / `DELETE /feedback/{id}` for Fit Memory
   - `POST /discover` and `POST /recommend` for server-side engine calls (or keep the engine client-side only if the catalog is public, which loses server-side Fit Memory)
   - `DELETE /profile` for account data deletion
4. **Save for later:** saved products are currently local-only. Add a `SavedProducts` table or a list attribute on the profile item, and corresponding API routes, if cloud sync is needed.
5. **Product images:** upload images to the `ProductImagesBucketName` bucket (for example under `products/<product-id>.webp`) and serve them with short-lived presigned URLs or a CloudFront OAC in front of S3. The current UI uses original vector illustrations, so this is optional for the demo.
6. **CORS:** change `AllowOrigin` in `infra/template.yaml` from `'*'` to your Amplify domain before production and redeploy.

Until those steps are done, the UI runs in local mode and the AWS API remains an independently testable backend.

---

## 9. Product images on S3

The bucket is private and encrypted. The demo does not ship raster images; product records carry `imageKey` such as `products/hm-everyday-tee.webp`. To use S3 images later:

```bash
BUCKET=<ProductImagesBucketName from outputs>
# Example: upload your own optimised images using the product image keys.
aws s3 cp ./local-product-images/hm-everyday-tee.webp "s3://$BUCKET/products/hm-everyday-tee.webp"
```

Do not make the bucket public. Use CloudFront with Origin Access Control or presigned GET URLs in the backend; never expose AWS credentials to the browser.

---

## 10. Operations and production hardening

Before treating this as production:

- Restrict CORS to the Amplify domain and add AWS WAF / API Gateway throttling and usage plans.
- Add CloudWatch alarms for Lambda errors, API 5xx responses and DynamoDB throttles.
- Add structured request logging without body measurements; body data must never be logged.
- Configure Cognito advanced security (compromised-credential checks, MFA options) and a custom domain.
- Enable DynamoDB deletion protection in addition to PITR and `Retain`.
- Add a documented data-retention policy and an account-deletion workflow with an SLA.
- Add end-to-end tests for Cognito sign-in, profile CRUD, feedback ownership and recommend output.
- Review brand chart licensing/evidence before any `verified` record is written.

---

## 11. Cost notes

The stack is serverless and scales to zero for the demo workload:

- Cognito pricing depends on monthly active users; small demos usually fall in the free tier.
- Lambda charges per request and GB-second; the engine is CPU-light and has no cold-start-heavy native dependencies.
- API Gateway REST charges per request; DynamoDB on-demand charges per read/write request unit; small demo tables stay tiny.
- S3 charges for storage and requests (only used if you upload images).
- EventBridge scheduled rules have minimal invocation cost.

Check the current AWS pricing pages for your region before quoting figures; no cost measurement was performed for this repository.

---

## 12. Cleanup

```bash
aws cloudformation delete-stack --stack-name fitverse
aws cloudformation wait stack-delete-complete --stack-name fitverse
```

Because DynamoDB tables and the S3 bucket have `DeletionPolicy: Retain`, delete them separately if you no longer need them:

```bash
aws dynamodb delete-table --table-name fitverse-profiles
aws dynamodb delete-table --table-name fitverse-products
aws dynamodb delete-table --table-name fitverse-feedback

BUCKET=<ProductImagesBucketName>
aws s3 rm "s3://$BUCKET" --recursive
aws s3 rb "s3://$BUCKET"
```

The Cognito user pool is removed with the stack in this template. Artifact buckets created by SAM's managed packaging may also remain; check the SAM deploy output if you need to remove them.

---

## 13. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `sam validate` says CodeUri is missing | Lambda bundle not built | Run `npm run build:lambda`; run commands from repo root with `-t infra/template.yaml` |
| `sam deploy` fails on S3 bucket name | Bucket name already exists globally | Bucket name includes account ID and region; if redeploying after a retained stack, delete the old retained bucket or change the name in the template |
| API returns `401 Unauthorized` | Missing/expired token, or using access token instead of ID token | Send `Authorization: Bearer <IdToken>` from a valid Cognito session |
| API returns `403 Missing Authentication Token` | Wrong URL/path or method, or no token on a protected route | Check `ApiUrl`, route table and `-X` method |
| `recommend` returns 422 "Create your Fit Passport" | No profile stored for that Cognito `sub` | `PUT /profile` first |
| Direct Lambda invoke says "Profile not found" for `demo-user` | Demo user not seeded | Run `SEED_DEMO_USER=1 AWS_REGION=... npx tsx scripts/seed-aws.ts` |
| `discover` returns zero products | Products table not seeded, or function points at another table | Run the seed script and run `aws dynamodb scan --table-name fitverse-products --select COUNT` |
| Direct invoke returns 500 `Missing FITVERSE table environment variables` | Invoking a function outside the stack | Use the deployed `fitverse-fit-engine` function, which has the SAM environment variables |
| Amplify build fails on Next.js version | Amplify app created with a static-only setup | Ensure Next.js SSR platform is selected and `amplify.yml` is used |

---

## 14. Verification status

| Item | Verified in this repository build? |
| --- | --- |
| Lambda TypeScript compiles | Yes, via `npm run typecheck` (includes `src/aws/lambda/handler.ts`) |
| Lambda bundle builds | Yes, `npm run build:lambda` produced `dist/lambda/index.mjs` |
| SAM template passes `sam validate` | Not run here; SAM CLI was not available in the build environment |
| Backend deployed to AWS | No — no AWS credentials were available |
| Seed script run against AWS | No |
| EventBridge schedule observed | No |
| Amplify frontend deployed | No |
| Cognito/API Gateway called from the Next.js UI | No — not implemented |

Do not describe the AWS resources as live until you have completed the steps above and observed the API responses yourself.
