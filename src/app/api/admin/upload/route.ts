import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { describeMongoError } from "@/lib/mongodb";
import { saveUpload } from "@/lib/uploads";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 30;

const types: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/pjpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function extOf(name: string) {
  const match = name.toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1] || "";
}

function contentTypeFor(file: File) {
  if (types[file.type]) return file.type === "image/jpg" || file.type === "image/pjpeg" ? "image/jpeg" : file.type;
  const ext = extOf(file.name);
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  return "";
}

export async function POST(request: Request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }

  try {
    const form = await request.formData();
    const file = form.get("image");
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "Choose an image file." }, { status: 400 });
    }

    const contentType = contentTypeFor(file);
    if (!contentType) {
      return NextResponse.json(
        { ok: false, error: "Use a JPG, PNG, or WebP image." },
        { status: 400 },
      );
    }

    // Vercel request body limit is ~4.5 MB; keep a safe margin.
    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json(
        { ok: false, error: "Image must be under 4 MB. The editor compresses photos automatically — try again." },
        { status: 400 },
      );
    }

    // Normalize WhatsApp / phone files that arrive with an empty MIME type.
    const normalized =
      file.type === contentType
        ? file
        : new File([file], file.name.replace(/\.[^.]+$/, "") + `.${types[contentType] || "jpg"}`, {
            type: contentType,
            lastModified: file.lastModified,
          });

    const saved = await saveUpload(normalized);
    return NextResponse.json({ ok: true, image: saved.url, id: saved.id });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: describeMongoError(error) || "Could not upload image." },
      { status: 500 },
    );
  }
}
