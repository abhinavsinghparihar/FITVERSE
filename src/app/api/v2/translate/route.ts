import { NextResponse } from "next/server";
import { translateApi } from "@/lib/universal/api";

export const dynamic = "force-dynamic";
const MAX_BYTES = 200_000;

/** Stateless endpoint: validates input and runs the deterministic engine. Nothing is stored. */
export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > MAX_BYTES) return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text || "{}");
  } catch {
    return NextResponse.json({ error: "Body must be valid JSON." }, { status: 400 });
  }
  const result = translateApi(body);
  return NextResponse.json(result.body, { status: result.status, headers: { "Cache-Control": "no-store" } });
}
