import { writeFile } from "fs/promises";
import path from "path";
import productsJson from "../../data/products.json";
import categoriesJson from "../../data/categories.json";
import enquiriesJson from "../../data/enquiries.json";
import testimonialsJson from "../../data/testimonials.json";
import heroSlidesJson from "../../data/hero-slides.json";
import { products as bundledProducts, testimonials as bundledTestimonials } from "@/data/site";
import { seedCategories } from "./catalog-helpers";
import type {
  Enquiry,
  HeroSlide,
  ProductItem,
  StoredCategory,
  Testimonial,
} from "./catalog-types";
import { mediaUrl, withProductMedia } from "./media";
import { normalizeProductColors } from "./product-colors";

export async function readFallbackProducts(): Promise<ProductItem[]> {
  const list = (Array.isArray(productsJson) && productsJson.length
    ? productsJson
    : bundledProducts) as ProductItem[];
  return list.map((product) =>
    withProductMedia({
      ...product,
      colors: normalizeProductColors(product.colors),
    }),
  );
}

export async function readFallbackCategories(): Promise<StoredCategory[]> {
  const list = (Array.isArray(categoriesJson) && categoriesJson.length
    ? categoriesJson
    : seedCategories()) as StoredCategory[];
  return list.map((category) => ({ ...category, image: mediaUrl(category.image) }));
}

export async function readFallbackEnquiries(): Promise<Enquiry[]> {
  return (Array.isArray(enquiriesJson) ? enquiriesJson : []) as Enquiry[];
}

export async function readFallbackTestimonials(): Promise<Testimonial[]> {
  if (Array.isArray(testimonialsJson) && testimonialsJson.length) {
    return testimonialsJson as Testimonial[];
  }
  return (bundledTestimonials || []).map((item, index) => ({
    id: `bundled-testimonial-${index}`,
    quote: item.quote,
    author: item.author,
    role: item.role,
    company: item.company,
    rating: item.rating,
    visible: true,
    displayOrder: index,
    createdAt: new Date(0).toISOString(),
  }));
}

/** Best-effort sync for local/dev. Vercel’s filesystem is read-only, so this is a no-op there. */
export async function writeFallbackProducts(products: ProductItem[]) {
  try {
    const file = path.join(process.cwd(), "data", "products.json");
    await writeFile(file, `${JSON.stringify(products, null, 2)}\n`, "utf8");
  } catch {
    // ignore read-only hosts
  }
}

export async function writeFallbackCategories(categories: StoredCategory[]) {
  try {
    const file = path.join(process.cwd(), "data", "categories.json");
    await writeFile(file, `${JSON.stringify(categories, null, 2)}\n`, "utf8");
  } catch {
    // ignore read-only hosts
  }
}

export async function writeFallbackTestimonials(testimonials: Testimonial[]) {
  try {
    const file = path.join(process.cwd(), "data", "testimonials.json");
    await writeFile(file, `${JSON.stringify(testimonials, null, 2)}\n`, "utf8");
  } catch {
    // ignore read-only hosts
  }
}

export async function readFallbackHeroSlides(): Promise<HeroSlide[]> {
  return (Array.isArray(heroSlidesJson) ? heroSlidesJson : []) as HeroSlide[];
}

export async function writeFallbackHeroSlides(slides: HeroSlide[]) {
  try {
    const file = path.join(process.cwd(), "data", "hero-slides.json");
    await writeFile(file, `${JSON.stringify(slides, null, 2)}\n`, "utf8");
  } catch {
    // ignore read-only hosts
  }
}
