import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import type { TestimonialInput } from "@/lib/catalog-types";
import { describeMongoError } from "@/lib/mongodb";
import { createTestimonial, getTestimonials } from "@/lib/testimonials";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }
  try {
    const testimonials = await getTestimonials({ includeHidden: true });
    return NextResponse.json({ ok: true, testimonials });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: describeMongoError(error) || "Could not load testimonials." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }
  try {
    const body = (await request.json()) as TestimonialInput;
    if (!body.quote?.trim() || !body.author?.trim()) {
      return NextResponse.json(
        { ok: false, error: "Quote and author are required." },
        { status: 400 },
      );
    }
    const testimonial = await createTestimonial(body);
    return NextResponse.json({ ok: true, testimonial });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save testimonial.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
