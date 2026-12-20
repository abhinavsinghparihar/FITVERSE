import { NextResponse } from "next/server";
import { readGuardedJson } from "@/lib/security";
import { z } from "zod";
import { fitMemoryEntrySchema, withProfileIdentity } from "@/lib/api-schemas";
import { fitProfileSchema } from "@/lib/profile";
import {
  DEFAULT_FILTERS,
  parseFitQuery,
  rankProductsByFit,
  type DiscoverFilters,
} from "@/lib/search";

const filtersSchema = z
  .object({
    brandId: z.string().max(80),
    category: z.enum(["T-Shirts", "Shirts", "Jeans", "Trousers", "Hoodies", "all"]),
    colorFamily: z.enum(["Black", "White", "Blue", "Beige", "Grey", "all"]),
    fitType: z.enum(["slim", "regular", "relaxed", "oversized", "all"]),
    maxPrice: z.number().min(100).max(5000),
    size: z.string().max(8),
    materialFamily: z.enum(["Cotton", "Denim", "Fleece", "Linen Blend", "Twill", "all"]),
    shoulderFit: z.enum(["Structured", "Regular", "Relaxed", "Dropped", "all"]),
    lengthFit: z.enum(["Cropped", "Regular", "Longline", "all"]),
  })
  .partial();

const discoverRequestSchema = z.object({
  query: z.string().max(400).optional(),
  filters: filtersSchema.optional(),
  profile: fitProfileSchema.nullable().optional(),
  fitMemory: z.array(fitMemoryEntrySchema).max(200).optional(),
});

export async function POST(request: Request) {
  const guarded = await readGuardedJson(request, { route: "discover", maxBytes: 131072 });
  if (!guarded.ok) return guarded.response;
  const body = guarded.body;

  const parsed = discoverRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid discovery request.",
        issues: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
      },
      { status: 400 },
    );
  }

  const baseFilters: DiscoverFilters = {
    ...DEFAULT_FILTERS,
    ...(parsed.data.filters as Partial<DiscoverFilters> | undefined),
  };
  const query = parsed.data.query?.trim() ?? "";
  const interpretation = query
    ? parseFitQuery(query, baseFilters)
    : { filters: baseFilters, detected: [] as string[], ignoredText: "" };

  const ranked = rankProductsByFit(
    interpretation.filters,
    parsed.data.profile ? withProfileIdentity(parsed.data.profile) : null,
    parsed.data.fitMemory ?? [],
  );

  return NextResponse.json({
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
      price: product.price,
      verificationStatus: product.verificationStatus,
      rankScore,
      recommendation,
    })),
  });
}
