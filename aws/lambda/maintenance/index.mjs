/**
 * FITVERSE daily catalog integrity job.
 * Triggered by Amazon EventBridge (schedule: rate(1 day)) via AWS SAM.
 *
 * Purpose: protect trust in the catalog. A product may only stay marked
 * "verified" when it has explicit verified-chart evidence. If a record claims
 * verification without a verifiedChartId, or still carries a demo source, the
 * job demotes it to "pending" and records a maintenance flag. It never promotes
 * demo data and never changes measurements.
 */

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION }));

export const handler = async () => {
  const tableName = process.env.PRODUCTS_TABLE;
  if (!tableName) throw new Error("PRODUCTS_TABLE is not configured.");

  const now = new Date().toISOString();
  let checked = 0;
  let corrected = 0;
  let exclusiveStartKey;

  do {
    const page = await ddb.send(
      new ScanCommand({
        TableName: tableName,
        ProjectionExpression:
          "productId, verificationStatus, measurementSource, verifiedChartId, catalogMaintenanceAt",
        ExclusiveStartKey: exclusiveStartKey,
      }),
    );

    for (const item of page.Items ?? []) {
      const productId = item.productId;
      if (typeof productId !== "string" || productId.length === 0) continue;
      checked += 1;

      let status = typeof item.verificationStatus === "string" ? item.verificationStatus : "pending";
      let flag;
      if (status === "verified") {
        const hasEvidence = typeof item.verifiedChartId === "string" && item.verifiedChartId.length > 0;
        const looksLikeDemo = /demo|sample/i.test(String(item.measurementSource ?? ""));
        if (!hasEvidence || looksLikeDemo) {
          status = "pending";
          flag = "missing_verified_chart_evidence";
          corrected += 1;
        }
      }

      let updateExpression = "SET catalogMaintenanceAt = :now, verificationStatus = :status";
      const values = { ":now": now, ":status": status };
      if (flag) {
        updateExpression += ", maintenanceFlag = :flag";
        values[":flag"] = flag;
      }
      if (flag) {
        updateExpression += " REMOVE verifiedChartId";
      }

      await ddb.send(
        new UpdateCommand({
          TableName: tableName,
          Key: { productId },
          UpdateExpression: updateExpression,
          ExpressionAttributeValues: values,
        }),
      );
    }

    exclusiveStartKey = page.LastEvaluatedKey;
  } while (exclusiveStartKey);

  const summary = { ok: true, checked, corrected, checkedAt: now };
  console.log("FITVERSE catalog maintenance:", JSON.stringify(summary));
  return summary;
};
