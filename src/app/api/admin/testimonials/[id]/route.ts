import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import type { TestimonialInput } from "@/lib/catalog-types";
import { deleteTestimonial, updateTestimonial } from "@/lib/testimonials";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: Context) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = (await request.json()) as TestimonialInput;
    if (!body.quote?.trim() || !body.author?.trim()) {
      return NextResponse.json(
        { ok: false, error: "Quote and author are required." },
        { status: 400 },
      );
    }
    const testimonial = await updateTestimonial(decodeURIComponent(id), body);
    if (!testimonial) {
      return NextResponse.json({ ok: false, error: "Testimonial not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, testimonial });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update testimonial.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request, context: Context) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const removed = await deleteTestimonial(decodeURIComponent(id));
    if (!removed) {
      return NextResponse.json({ ok: false, error: "Testimonial not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete testimonial.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
