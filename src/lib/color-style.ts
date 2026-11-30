import type { CSSProperties } from "react";
import type { ProductColor } from "@/data/site";

/**
 * Background style for a colour swatch. Two-tone colours (those with `hex2`)
 * are drawn as a split circle so combinations like "RED / BLUE" read clearly.
 */
export function swatchStyle(color: Pick<ProductColor, "hex" | "hex2">): CSSProperties {
  if (color.hex2) {
    return {
      backgroundColor: color.hex,
      backgroundImage: `linear-gradient(135deg, ${color.hex} 0%, ${color.hex} 50%, ${color.hex2} 50%, ${color.hex2} 100%)`,
    };
  }
  return { backgroundColor: color.hex };
}
