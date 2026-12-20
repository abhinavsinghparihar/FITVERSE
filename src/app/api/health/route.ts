import { NextResponse } from "next/server";
import { BRANDS } from "@/data/brands";
import { PRODUCTS } from "@/data/products";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({
    ok: true,
    service: "fitverse",
    mode: "local-demo",
    version: "1.0.0",
    dataStatus: "sample demo data, not official brand charts",
    brands: BRANDS.length,
    products: PRODUCTS.length,
    timestamp: new Date().toISOString(),
  });
}
