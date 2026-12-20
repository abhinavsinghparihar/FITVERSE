import { NextResponse } from "next/server";
import { readGuardedJson } from "@/lib/security";
import { translateRequestSchema } from "@/lib/api-schemas";
import { translateSize } from "@/lib/translator";

export async function POST(request: Request) {
  const guarded = await readGuardedJson(request, { route: "translate", maxBytes: 4096 });
  if (!guarded.ok) return guarded.response;
  const body = guarded.body;

  const parsed = translateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid translation request.",
        issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
      },
      { status: 400 },
    );
  }

  const result = translateSize(parsed.data);
  if (!result.available) {
    return NextResponse.json({ ok: false, error: result.reason }, { status: 422 });
  }

  return NextResponse.json({ ok: true, data: result });
}
