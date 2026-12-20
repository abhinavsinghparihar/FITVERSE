import { NextResponse } from "next/server";
import { readGuardedJson } from "@/lib/security";
import { PRODUCT_MAP } from "@/data/products";
import { recommendRequestSchema, withProfileIdentity } from "@/lib/api-schemas";
import { recommendSize } from "@/lib/engine";

export async function POST(request: Request) {
  const guarded = await readGuardedJson(request, { route: "recommend", maxBytes: 131072 });
  if (!guarded.ok) return guarded.response;
  const body = guarded.body;

  const parsed = recommendRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid recommendation request.",
        issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
      },
      { status: 400 },
    );
  }

  const product = PRODUCT_MAP[parsed.data.productId];
  if (!product) {
    return NextResponse.json({ ok: false, error: "Product not found." }, { status: 404 });
  }

  const result = recommendSize(withProfileIdentity(parsed.data.profile), product, parsed.data.fitMemory ?? []);
  return NextResponse.json({ ok: true, data: result });
}
