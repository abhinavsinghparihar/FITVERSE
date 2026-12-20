/**
 * Seeds the FITVERSE DynamoDB product catalogue with the same 50 labelled demo
 * products used by the local app. Requires AWS credentials with DynamoDB write
 * access. Nothing is uploaded unless you run this script yourself.
 *
 * Usage:
 *   AWS_REGION=ap-south-1 npx tsx scripts/seed-aws.ts
 *
 * Optional:
 *   SEED_DEMO_USER=1  also writes the sample Fit Passport under userId "demo-user"
 *                     for local SAM invoke tests. Never use that account in production.
 */

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { BatchWriteCommand, DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { PRODUCTS } from "../src/data/products";
import { DEMO_PROFILE } from "../src/lib/profile";

const region = process.env.AWS_REGION ?? process.env.AWS_DEFAULT_REGION;
if (!region) {
  console.error("Set AWS_REGION (for example ap-south-1) before seeding.");
  process.exit(1);
}

const productsTable = process.env.PRODUCTS_TABLE ?? "fitverse-products";
const profilesTable = process.env.PROFILES_TABLE ?? "fitverse-profiles";
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));

async function batchWriteProducts() {
  const items = PRODUCTS.map((product) => ({
    ...product,
    productId: product.id,
    entityType: "product",
    seededAt: new Date().toISOString(),
  }));

  let written = 0;
  for (let index = 0; index < items.length; index += 25) {
    const chunk = items.slice(index, index + 25);
    let pending = chunk.map((item) => ({ PutRequest: { Item: item } }));
    let attempts = 0;

    while (pending.length > 0) {
      attempts += 1;
      if (attempts > 6) throw new Error("DynamoDB batch write did not settle after 6 attempts.");
      const response = await ddb.send(
        new BatchWriteCommand({
          RequestItems: { [productsTable]: pending },
        }),
      );
      const unprocessed = response.UnprocessedItems?.[productsTable] ?? [];
      written += pending.length - unprocessed.length;
      pending = unprocessed as typeof pending;
      if (pending.length > 0) await new Promise((resolve) => setTimeout(resolve, 250 * attempts));
    }
  }
  return written;
}

async function seedDemoUser() {
  const now = new Date().toISOString();
  await ddb.send(
    new PutCommand({
      TableName: profilesTable,
      Item: {
        userId: "demo-user",
        profile: {
          heightCm: DEMO_PROFILE.heightCm,
          weightKg: DEMO_PROFILE.weightKg,
          chestCm: DEMO_PROFILE.chestCm,
          waistCm: DEMO_PROFILE.waistCm,
          shoulderCm: DEMO_PROFILE.shoulderCm,
          fitPreference: DEMO_PROFILE.fitPreference,
          categoryFocus: DEMO_PROFILE.categoryFocus,
        },
        updatedAt: now,
        isSample: true,
      },
    }),
  );
}

async function main() {
  console.log(`Seeding ${PRODUCTS.length} demo products into ${productsTable} (${region})...`);
  const written = await batchWriteProducts();
  console.log(`Wrote ${written} product records. Every record keeps verificationStatus="demo" and its demo measurement source.`);

  if (process.env.SEED_DEMO_USER === "1") {
    await seedDemoUser();
    console.log(`Sample Fit Passport written to ${profilesTable} under userId "demo-user" (local testing only).`);
  }
}

main().catch((error) => {
  console.error("Seeding failed:", error);
  process.exit(1);
});
