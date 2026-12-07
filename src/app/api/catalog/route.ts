import { NextResponse } from "next/server";
import { getCategories, getProducts } from "@/lib/catalog";
import { describeMongoError, isMongoConfigured } from "@/lib/mongodb";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export async function GET() {
  try {
    const [products, categories] = await Promise.all([getProducts(), getCategories()]);
    return NextResponse.json(
      {
        ok: true,
        source: isMongoConfigured() ? "mongo" : "fallback",
        products,
        categories,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      },
    );
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: describeMongoError(error) || "Could not load catalog." },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
