import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import type { HeroSlideInput } from "@/lib/catalog-types";
import { deleteHeroSlide, updateHeroSlide } from "@/lib/hero";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: Context) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = (await request.json()) as HeroSlideInput;
    if (!body.categoryName?.trim()) {
      return NextResponse.json(
        { ok: false, error: "Category name is required." },
        { status: 400 },
      );
    }
    const slide = await updateHeroSlide(decodeURIComponent(id), body);
    if (!slide) {
      return NextResponse.json({ ok: false, error: "Hero slide not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, slide });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update hero slide.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request, context: Context) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const removed = await deleteHeroSlide(decodeURIComponent(id));
    if (!removed) {
      return NextResponse.json({ ok: false, error: "Hero slide not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete hero slide.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
