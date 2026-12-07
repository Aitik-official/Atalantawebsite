/** Resize and recompress an image in the browser before uploading. */

const MAX_EDGE = 1600;
const JPEG_QUALITY = 0.82;
const MAX_OUTPUT_BYTES = 3.5 * 1024 * 1024;

function extensionOf(name: string) {
  const match = name.toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1] || "";
}

export function looksLikeImageFile(file: File) {
  if (file.type.startsWith("image/")) return true;
  return ["jpg", "jpeg", "png", "webp"].includes(extensionOf(file.name));
}

function loadImage(file: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read this image. Try JPG or PNG."));
    };
    img.src = url;
  });
}

/**
 * Compresses large phone/WhatsApp photos so uploads stay under the Vercel body
 * limit and MongoDB insert stays fast. Returns the original file when already small.
 */
export async function compressImageForUpload(file: File): Promise<File> {
  if (!looksLikeImageFile(file)) {
    throw new Error("Use a JPG, PNG, or WebP image.");
  }

  // Tiny files are fine as-is (and keep PNG transparency when small).
  if (file.size <= 900 * 1024 && (file.type === "image/png" || file.type === "image/webp")) {
    return file;
  }

  const image = await loadImage(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare image for upload.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (!result) reject(new Error("Could not compress image."));
        else resolve(result);
      },
      "image/jpeg",
      JPEG_QUALITY,
    );
  });

  if (blob.size > MAX_OUTPUT_BYTES) {
    throw new Error("Image is still too large after compression. Try a smaller photo.");
  }

  const base = file.name.replace(/\.[^.]+$/, "") || "product";
  return new File([blob], `${base}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
}
