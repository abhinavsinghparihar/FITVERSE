/**
 * FITVERSE v2 Lambda entry point.
 * Bundled by scripts/build-lambda.mjs to dist/lambda-v2/index.mjs.
 * Storage: one DynamoDB table (PK userId, SK "META" | "MEMBER#<id>"), encrypted at rest.
 * Prepared for AWS; not exercised against a live account in this repository's build environment.
 */
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { BatchWriteCommand, DynamoDBDocumentClient, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { route, type ApiEvent, type StateRepo } from "./universal-core";
import { emptyState } from "../../lib/universal/store";
import type { FamilyState, Member, MemberData } from "../../lib/universal/types";

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION }));

function table(): string {
  const name = process.env.FAMILY_TABLE;
  if (!name) throw new Error("FAMILY_TABLE is not configured.");
  return name;
}

async function listKeys(userId: string): Promise<Array<{ userId: string; sk: string; item: Record<string, unknown> }>> {
  const out: Array<{ userId: string; sk: string; item: Record<string, unknown> }> = [];
  let key: Record<string, unknown> | undefined;
  do {
    const page = await ddb.send(new QueryCommand({ TableName: table(), KeyConditionExpression: "userId = :u", ExpressionAttributeValues: { ":u": userId }, ExclusiveStartKey: key }));
    for (const item of page.Items ?? []) out.push({ userId, sk: String(item.sk), item });
    key = page.LastEvaluatedKey;
  } while (key);
  return out;
}

async function batch(requests: Array<Record<string, unknown>>): Promise<void> {
  for (let i = 0; i < requests.length; i += 25) {
    let pending: Array<Record<string, unknown>> = requests.slice(i, i + 25);
    for (let attempt = 0; attempt < 4 && pending.length > 0; attempt += 1) {
      const res = await ddb.send(new BatchWriteCommand({ RequestItems: { [table()]: pending as never } }));
      pending = (res.UnprocessedItems?.[table()] as Array<Record<string, unknown>> | undefined) ?? [];
    }
    if (pending.length > 0) throw new Error("DynamoDB did not accept every write.");
  }
}

export const dynamoRepo: StateRepo = {
  async load(userId) {
    const rows = await listKeys(userId);
    if (rows.length === 0) return null;
    const state: FamilyState = emptyState();
    for (const { sk, item } of rows) {
      if (sk === "META") state.activeMemberId = (item.activeMemberId as string | null) ?? null;
      if (sk.startsWith("MEMBER#")) {
        const member = item.member as Member;
        state.members.push(member);
        state.data[member.id] = item.data as MemberData;
      }
    }
    state.members.sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
    return state;
  },

  async save(userId, state) {
    const existing = await listKeys(userId);
    const keep = new Set(["META", ...state.members.map((m) => `MEMBER#${m.id}`)]);
    const deletes = existing.filter((r) => !keep.has(r.sk)).map((r) => ({ DeleteRequest: { Key: { userId, sk: r.sk } } }));
    await ddb.send(new PutCommand({ TableName: table(), Item: { userId, sk: "META", activeMemberId: state.activeMemberId, updatedAt: new Date().toISOString() } }));
    const puts = state.members.map((m) => ({ PutRequest: { Item: { userId, sk: `MEMBER#${m.id}`, member: m, data: state.data[m.id], updatedAt: new Date().toISOString() } } }));
    await batch([...puts, ...deletes]);
  },

  async deleteAll(userId) {
    const rows = await listKeys(userId);
    await batch(rows.map((r) => ({ DeleteRequest: { Key: { userId, sk: r.sk } } })));
  },
};

export const handler = (event: ApiEvent) => route(event, dynamoRepo);
