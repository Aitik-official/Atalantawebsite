"use client";

import { useMemo, useState } from "react";
import type { ProductColor } from "@/data/site";
import ProductColorSwatches from "@/components/ProductColorSwatches";
import { mediaUrl } from "@/lib/media";
import { swatchStyle } from "@/lib/color-style";

function matchUrl(a?: string, b?: string) {
  const left = mediaUrl(a || "") || (a || "").trim();
  const right = mediaUrl(b || "") || (b || "").trim();
  return Boolean(left) && left === right;
}

export default function ProductColorImage({
  title,
  image,
  gallery = [],
  subcategory,
  colors = [],
}: {
  title: string;
  image: string;
  gallery?: string[];
  subcategory: string;
  colors?: ProductColor[];
}) {
  const [selected, setSelected] = useState(0);
  const [manualImage, setManualImage] = useState<string | null>(null);
  const active = colors[selected];
  const current = mediaUrl(manualImage || active?.image || image);

  const thumbs = useMemo(() => {
    const items = [image, ...gallery, ...colors.map((color) => color.image || "")]
      .map((item) => mediaUrl(item.trim()) || item.trim())
      .filter(Boolean);
    return Array.from(new Set(items));
  }, [image, gallery, colors]);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-3xl border border-slate-200/90 bg-gradient-to-b from-slate-50 to-white p-4 sm:p-5 shadow-sm">
        <img
          src={current}
          alt={active ? `${title} - ${active.name}` : title}
          width={800}
          height={800}
          className="h-full w-full object-contain"
          decoding="async"
          fetchPriority="high"
        />
        <span className="absolute left-4 top-4 rounded-full bg-[#0090d0] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-sm">
          {subcategory}
        </span>
        {active ? (
          <span className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3 py-1 text-xs font-bold text-slate-800 shadow-sm">
            <span
              className="h-3.5 w-3.5 rounded-full border border-slate-200"
              style={swatchStyle(active)}
            />
            {active.name}
          </span>
        ) : null}
      </div>

      <ProductColorSwatches
        colors={colors}
        selected={selected}
        onSelect={(index) => {
          setManualImage(null);
          setSelected(index);
        }}
      />

      {thumbs.length > 1 ? (
        <div className="grid grid-cols-4 gap-3">
          {thumbs.map((img) => {
            const colorIndex = colors.findIndex((color) => matchUrl(color.image, img));
            const isActive = matchUrl(current, img);
            return (
              <button
                key={img}
                type="button"
                onClick={() => {
                  if (colorIndex >= 0) {
                    setManualImage(null);
                    setSelected(colorIndex);
                    return;
                  }
                  setManualImage(img);
                }}
                className={`flex aspect-square items-center justify-center overflow-hidden rounded-xl border bg-white p-1.5 shadow-sm ${
                  isActive ? "border-[#0090d0]" : "border-slate-200"
                }`}
              >
                <img
                  src={img}
                  alt=""
                  width={160}
                  height={160}
                  className="h-full w-full object-contain"
                  loading="lazy"
                  decoding="async"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
