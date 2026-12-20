# FITVERSE v2 AWS Deployment

**Status: prepared, not deployed.** No AWS credentials were available when this was built. The template and code have been checked statically (TypeScript, esbuild bundle, unit tests against an in-memory repository and fake `fetch`). They have **not** been run against a live AWS account. Local mode is fully functional without any of this.

## What is connected

| AWS service | Role | Where |
| --- | --- | --- |
| Amplify Hosting | Hosts the Next.js app | `amplify.yml` |
| Cognito | Hosted UI sign-in, OAuth code flow with PKCE, public app client | `infra/template.yaml`, `src/lib/universal/auth.ts` |
| API Gateway | `/v2/*` routes, Cognito authorizer, throttling, CORS limited to your site | `infra/template.yaml` |
| Lambda | `fitverse-universal` runs the same deterministic engine | `src/aws/lambda/universal.ts` |
| DynamoDB | `FamilyTable` (PK `userId` = Cognito `sub`, SK `META` / `MEMBER#id`), encrypted, PITR | `universal.ts` |
| S3 | Private product image bucket (created by the original template) | `infra/template.yaml` |
| EventBridge | Daily catalog integrity Lambda (original) | `infra/template.yaml` |

Frontend to AWS goes through `ApiGatewayAdapter` (`src/lib/universal/adapter.ts`). Without configuration the app silently stays in local mode.

## Routes

| Method and path | Purpose |
| --- | --- |
| `GET /v2/state`, `PUT /v2/state` | Load or save the signed-in user's family passports |
| `GET /v2/export` | Data export |
| `DELETE /v2/account` | Delete every item for the user |
| `POST /v2/recommend` / `/footwear` / `/translate` / `/discover` | Engine calls |

User identity is read only from the authorizer's verified `claims.sub`, never from the body.

## Deploy

Prerequisites: AWS CLI configured, AWS SAM CLI, Node 20+.

```powershell
npm install
npm run build:lambda        # creates dist/lambda and dist/lambda-v2
sam validate --template-file infra/template.yaml
sam deploy --guided --template-file infra/template.yaml `
  --parameter-overrides FrontendUrl=http://localhost:3000 CognitoDomainPrefix=fitverse-yourname-123
```

Choose a globally unique `CognitoDomainPrefix`. After the deploy, read the stack **Outputs**: `ApiUrl`, `UserPoolClientId`, `CognitoHostedUiDomain`.

### Configure the frontend

Create `.env.local` (and the same variables in Amplify **Environment variables**):

```
NEXT_PUBLIC_FITVERSE_BACKEND=aws
NEXT_PUBLIC_FITVERSE_API_URL=<ApiUrl output>
NEXT_PUBLIC_COGNITO_DOMAIN=<CognitoHostedUiDomain output>
NEXT_PUBLIC_COGNITO_CLIENT_ID=<UserPoolClientId output>
```

These are public values. No AWS secret belongs in the frontend. `next.config.ts` adds the API and Cognito origins to the CSP `connect-src` automatically.

### Host on Amplify

1. Push the repository to GitHub/CodeCommit and connect it in Amplify Hosting. `amplify.yml` is included.
2. Add the environment variables above.
3. Re-run `sam deploy` with `FrontendUrl=https://<your-amplify-domain>` so Cognito callback URLs and API CORS allow the live site.

### Smoke test after deploy

1. Open the site, go to **Dashboard**, choose **Sign in**, register, return.
2. Create a profile; confirm an item appears in the `FamilyTable` DynamoDB table under your `sub`.
3. Sign in on a second browser; the profile should load.
4. **Delete all my data** removes the DynamoDB items.

## Sync rule

First sign-in: if the cloud copy has profiles it wins; otherwise the local copy is uploaded. Afterwards changes are saved to the cloud about 0.8 seconds after each edit. The demo workspace is never synced.

## Known gaps

- Cognito Hosted UI flow and DynamoDB repository are untested against live AWS.
- Tokens are held in `sessionStorage` (tab lifetime). A strict production setup may prefer an HTTP-only cookie via a backend-for-frontend.
- Product images are SVG illustrations; the S3 bucket is not used by v2 yet.
- No offline conflict merge: last write wins per profile set.
