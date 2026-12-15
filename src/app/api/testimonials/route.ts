import { NextResponse } from "next/server";
import { describeMongoError } from "@/lib/mongodb";
import { getTestimonials } from "@/lib/testimonials";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export async function GET() {
  try {
    const testimonials = await getTestimonials({ includeHidden: false });
    return NextResponse.json(
      { ok: true, testimonials },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      },
    );
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: describeMongoError(error) || "Could not load testimonials." },
      { status: 500 },
    );
  }
}
