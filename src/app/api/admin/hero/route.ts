import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import type { HeroSlideInput } from "@/lib/catalog-types";
import { createHeroSlide, getHeroSlides } from "@/lib/hero";
import { describeMongoError } from "@/lib/mongodb";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }
  try {
    const slides = await getHeroSlides({ includeHidden: true });
    return NextResponse.json({ ok: true, slides });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: describeMongoError(error) || "Could not load hero slides." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }
  try {
    const body = (await request.json()) as HeroSlideInput;
    if (!body.categoryName?.trim()) {
      return NextResponse.json(
        { ok: false, error: "Category name is required." },
        { status: 400 },
      );
    }
    const slide = await createHeroSlide(body);
    return NextResponse.json({ ok: true, slide });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save hero slide.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
