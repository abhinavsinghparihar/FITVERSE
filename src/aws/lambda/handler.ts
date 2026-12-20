/**
 * FITVERSE Fit Engine Lambda handler
 * ----------------------------------
 * Bundled to dist/lambda/index.mjs by scripts/build-lambda.mjs and deployed by
 * infra/template.yaml. API Gateway uses a Cognito user-pool authorizer, so the
 * caller's identity always comes from verified JWT claims (`sub`).
 *
 * This handler is prepared for AWS deployment. It is not invoked by the local
 * Next.js demo, which runs the same engine in-process and through /api routes.
 */

import { randomUUID } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  BatchWriteCommand,
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb";
import { z } from "zod";
import { fitFeedbackValuesSchema, translateRequestSchema } from "@/lib/api-schemas";
import { recommendSize } from "@/lib/engine";
import { fitProfileSchema } from "@/lib/profile";
import { DEFAULT_FILTERS, parseFitQuery, rankProductsByFit } from "@/lib/search";
import { translateSize } from "@/lib/translator";
import type {
  Category,
  FitFeedbackValues,
  FitMemoryEntry,
  FitPreference,
  FitProfile,
  Product,
} from "@/lib/types";

interface LambdaEvent {
  httpMethod?: string;
  resource?: string;
  path?: string;
  pathParameters?: Record<string, string> | null;
  body?: string | null;
  isBase64Encoded?: boolean;
  requestContext?: {
    authorizer?: {
      claims?: Record<string, string>;
    };
  };
}

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION }));

function tableNames() {
  const profiles = process.env.PROFILES_TABLE;
  const products = process.env.PRODUCTS_TABLE;
  const feedback = process.env.FEEDBACK_TABLE;
  if (!profiles || !products || !feedback) {
    throw new Error("Missing FITVERSE table environment variables.");
  }
  return { profiles, products, feedback };
}

class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

function json(statusCode: number, payload: unknown) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
    body: JSON.stringify(payload),
  };
}

function parseBody(event: LambdaEvent): unknown {
  const raw = event.body;
  if (!raw) return {};
  const text = event.isBase64Encoded ? Buffer.from(raw, "base64").toString("utf8") : raw;
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "Request body must be valid JSON.");
  }
}

async function loadProfile(userId: string): Promise<FitProfile | null> {
  const { profiles } = tableNames();
  const result = await ddb.send(new GetCommand({ TableName: profiles, Key: { userId } }));
  const item = result.Item;
  if (!item || !item.profile || typeof item.profile !== "object") return null;
  const stored = item.profile as Omit<FitProfile, "id" | "updatedAt" | "isSample">;
  return {
    ...stored,
    id: userId,
    updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : new Date().toISOString(),
    isSample: false,
  };
}

async function loadFeedback(userId: string): Promise<FitMemoryEntry[]> {
  const { feedback } = tableNames();
  const result = await ddb.send(
    new QueryCommand({
      TableName: feedback,
      KeyConditionExpression: "userId = :userId",
      ExpressionAttributeValues: { ":userId": userId },
    }),
  );
  return (result.Items ?? [])
    .map((item) => ({
      id: String(item.feedbackId ?? item.id ?? ""),
      productId: String(item.productId ?? ""),
      productName: String(item.productName ?? ""),
      brandId: String(item.brandId ?? ""),
      category: item.category as Category,
      fitType: item.fitType as FitPreference,
      purchasedSize: typeof item.purchasedSize === "string" ? item.purchasedSize : undefined,
      feedback: (item.feedback ?? {}) as FitFeedbackValues,
      createdAt: String(item.createdAt ?? ""),
      updatedAt: String(item.updatedAt ?? ""),
    }))
    .filter((entry) => entry.id.length > 0);
}

async function loadProduct(productId: string): Promise<Product | null> {
  const { products } = tableNames();
  const result = await ddb.send(new GetCommand({ TableName: products, Key: { productId } }));
  return result.Item ? toProduct(result.Item) : null;
}

function toProduct(item: Record<string, unknown>): Product {
  const id = String(item.productId ?? item.id ?? "");
  return {
    ...(item as unknown as Product),
    id,
    slug: typeof item.slug === "string" && item.slug ? item.slug : id,
  };
}

async function loadAllProducts(): Promise<Product[]> {
  const { products } = tableNames();
  const result = await ddb.send(new ScanCommand({ TableName: products }));
  return (result.Items ?? []).map(toProduct).filter((product) => product.id.length > 0);
}

async function handleProfile(event: LambdaEvent, userId: string) {
  const { profiles } = tableNames();
  const method = (event.httpMethod ?? "GET").toUpperCase();

  if (method === "GET") {
    const profile = await loadProfile(userId);
    if (!profile) throw new HttpError(404, "No Fit Passport found for this account.");
    return json(200, { ok: true, profile });
  }

  if (method === "PUT" || method === "POST") {
    const body = parseBody(event);
    const parsed = z.object({ profile: fitProfileSchema }).safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, "Invalid Fit Passport. Check heights, ranges and required measurements.");
    }
    const now = new Date().toISOString();
    await ddb.send(
      new PutCommand({
        TableName: profiles,
        Item: {
          userId,
          profile: parsed.data.profile,
          updatedAt: now,
          isSample: false,
        },
      }),
    );
    return json(200, { ok: true, updatedAt: now });
  }

  if (method === "DELETE") {
    const { feedback } = tableNames();
    const existing = await ddb.send(
      new QueryCommand({
        TableName: feedback,
        KeyConditionExpression: "userId = :userId",
        ExpressionAttributeValues: { ":userId": userId },
        ProjectionExpression: "feedbackId",
      }),
    );
    const ids = (existing.Items ?? []).map((item) => String(item.feedbackId ?? "")).filter(Boolean);
    let deletedFeedback = 0;
    for (let index = 0; index < ids.length; index += 25) {
      const chunk = ids.slice(index, index + 25);
      await ddb.send(
        new BatchWriteCommand({
          RequestItems: {
            [feedback]: chunk.map((feedbackId) => ({ DeleteRequest: { Key: { userId, feedbackId } } })),
          },
        }),
      );
      deletedFeedback += chunk.length;
    }
    await ddb.send(new DeleteCommand({ TableName: profiles, Key: { userId } }));
    return json(200, { ok: true, deletedProfile: true, deletedFeedback });
  }

  throw new HttpError(405, "Method not allowed.");
}

async function handleFeedback(event: LambdaEvent, userId: string) {
  const { feedback } = tableNames();
  const method = (event.httpMethod ?? "GET").toUpperCase();

  if (method === "GET") {
    return json(200, { ok: true, feedback: await loadFeedback(userId) });
  }

  if (method === "POST") {
    const body = parseBody(event);
    const parsed = z
      .object({
        productId: z.string().min(1).max(120),
        purchasedSize: z.string().min(1).max(8).optional(),
        feedback: fitFeedbackValuesSchema,
      })
      .safeParse(body);
    if (!parsed.success) {
      throw new HttpError(400, "Invalid feedback. Provide a product and at least one valid fit response.");
    }
    const feedbackValues = parsed.data.feedback;
    if (Object.keys(feedbackValues).length === 0) {
      throw new HttpError(400, "Feedback must include at least one fit response.");
    }
    const product = await loadProduct(parsed.data.productId);
    if (!product) throw new HttpError(404, "Product not found.");

    const now = new Date().toISOString();
    const feedbackId = randomUUID();
    const entry: FitMemoryEntry = {
      id: feedbackId,
      productId: product.id,
      productName: product.name,
      brandId: product.brandId,
      category: product.category,
      fitType: product.fitType,
      purchasedSize: parsed.data.purchasedSize,
      feedback: feedbackValues,
      createdAt: now,
      updatedAt: now,
      isSample: false,
    };
    await ddb.send(new PutCommand({ TableName: feedback, Item: { ...entry, userId, feedbackId } }));
    return json(201, { ok: true, entry });
  }

  if (method === "DELETE") {
    const feedbackId = event.pathParameters?.feedbackId;
    if (!feedbackId) throw new HttpError(400, "Missing feedback id.");
    try {
      await ddb.send(
        new DeleteCommand({
          TableName: feedback,
          Key: { userId, feedbackId },
          ConditionExpression: "attribute_exists(feedbackId)",
        }),
      );
    } catch (error) {
      if (error instanceof Error && error.name === "ConditionalCheckFailedException") {
        throw new HttpError(404, "Feedback entry not found for this account.");
      }
      throw error;
    }
    return json(200, { ok: true, deleted: feedbackId });
  }

  throw new HttpError(405, "Method not allowed.");
}

async function handleRecommend(event: LambdaEvent, userId: string) {
  const body = parseBody(event);
  const parsed = z.object({ productId: z.string().min(1).max(120) }).safeParse(body);
  if (!parsed.success) throw new HttpError(400, "Provide a valid productId.");

  const profile = await loadProfile(userId);
  if (!profile) throw new HttpError(422, "Create your Fit Passport before requesting a recommendation.");
  const product = await loadProduct(parsed.data.productId);
  if (!product) throw new HttpError(404, "Product not found.");
  const memory = await loadFeedback(userId);

  return json(200, { ok: true, data: recommendSize(profile, product, memory) });
}

async function handleTranslate(event: LambdaEvent) {
  const parsed = translateRequestSchema.safeParse(parseBody(event));
  if (!parsed.success) throw new HttpError(400, "Invalid translation request.");
  const result = translateSize(parsed.data);
  if (!result.available) throw new HttpError(422, result.reason);
  return json(200, { ok: true, data: result });
}

async function handleDiscover(event: LambdaEvent, userId: string) {
  const body = parseBody(event);
  const parsed = z.object({ query: z.string().max(400).optional() }).safeParse(body);
  if (!parsed.success) throw new HttpError(400, "Invalid discovery request.");

  const query = parsed.data.query?.trim() ?? "";
  const interpretation = query
    ? parseFitQuery(query, DEFAULT_FILTERS)
    : { filters: DEFAULT_FILTERS, detected: [] as string[] };
  const profile = await loadProfile(userId);
  const memory = profile ? await loadFeedback(userId) : [];
  const products = await loadAllProducts();
  const ranked = rankProductsByFit(interpretation.filters, profile, memory, products);

  return json(200, {
    ok: true,
    query: query || null,
    filters: interpretation.filters,
    detected: interpretation.detected,
    count: ranked.length,
    results: ranked.map(({ product, recommendation, rankScore }) => ({
      productId: product.id,
      slug: product.slug,
      brandId: product.brandId,
      name: product.name,
      category: product.category,
      fitType: product.fitType,
      verificationStatus: product.verificationStatus,
      rankScore,
      recommendation,
    })),
  });
}

export const handler = async (event: LambdaEvent) => {
  try {
    const userId = event.requestContext?.authorizer?.claims?.sub;
    if (!userId) return json(401, { ok: false, error: "Unauthorized. A valid Cognito token is required." });

    const resource = (event.resource ?? event.path ?? "/").replace(/\/+$/, "") || "/";
    const method = (event.httpMethod ?? "GET").toUpperCase();

    if (resource === "/profile") return await handleProfile(event, userId);
    if (resource === "/feedback" || resource === "/feedback/{feedbackId}") return await handleFeedback(event, userId);
    if (resource === "/recommend" && method === "POST") return await handleRecommend(event, userId);
    if (resource === "/translate" && method === "POST") return await handleTranslate(event);
    if (resource === "/discover" && method === "POST") return await handleDiscover(event, userId);

    return json(404, { ok: false, error: "Route not found." });
  } catch (error) {
    if (error instanceof HttpError) return json(error.status, { ok: false, error: error.message });
    console.error("FITVERSE FitEngine error:", error);
    return json(500, { ok: false, error: "Internal server error." });
  }
};
