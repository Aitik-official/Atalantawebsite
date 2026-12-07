import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { bulkDeleteProducts, bulkTransferProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

type BulkBody = {
  action?: "delete" | "transfer";
  ids?: string[];
  category?: string;
  subcategory?: string;
};

export async function POST(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as BulkBody;
    const ids = Array.isArray(body.ids) ? body.ids : [];
    if (ids.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Select at least one product." },
        { status: 400 },
      );
    }

    if (body.action === "delete") {
      const result = await bulkDeleteProducts(ids);
      return NextResponse.json({ ok: true, ...result });
    }

    if (body.action === "transfer") {
      if (!body.category?.trim()) {
        return NextResponse.json(
          { ok: false, error: "Target category is required." },
          { status: 400 },
        );
      }
      const result = await bulkTransferProducts(
        ids,
        body.category,
        body.subcategory || "",
      );
      return NextResponse.json({ ok: true, ...result });
    }

    return NextResponse.json(
      { ok: false, error: "Unknown bulk action." },
      { status: 400 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Bulk action failed.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
