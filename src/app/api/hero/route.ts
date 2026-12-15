import { NextResponse } from "next/server";
import { getHeroSlides } from "@/lib/hero";
import { describeMongoError } from "@/lib/mongodb";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export async function GET() {
  try {
    const slides = await getHeroSlides({ includeHidden: false });
    return NextResponse.json(
      { ok: true, slides },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      },
    );
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: describeMongoError(error) || "Could not load hero slides." },
      { status: 500 },
    );
  }
}
