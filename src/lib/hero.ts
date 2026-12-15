import { randomUUID } from "crypto";
import type { HeroSlide, HeroSlideInput, HeroSlideSubcategory } from "./catalog-types";
import { readFallbackHeroSlides, writeFallbackHeroSlides } from "./json-store";
import { ensureMongoSeeded } from "./mongo-seed";
import { mediaUrl } from "./media";
import {
  describeMongoError,
  getCollection,
  isMongoConfigured,
  stripMongoId,
} from "./mongodb";

type HeroSlideDoc = HeroSlide;

async function heroCol() {
  return getCollection<HeroSlideDoc>("hero_slides");
}

async function heroColReady() {
  await ensureMongoSeeded();
  return heroCol();
}

function normalizeSubs(items: HeroSlideSubcategory[] = []): HeroSlideSubcategory[] {
  return items
    .map((item) => ({
      name: (item.name || "").trim(),
      href: (item.href || "").trim() || "/",
      productTitle: (item.productTitle || "").trim() || (item.name || "").trim(),
      price: (item.price || "").trim(),
      image: mediaUrl((item.image || "").trim()) || (item.image || "").trim(),
    }))
    .filter((item) => item.name);
}

function toSlide(doc: HeroSlideDoc): HeroSlide {
  const slide = stripMongoId(doc) as HeroSlide;
  return {
    ...slide,
    bgImage: mediaUrl(slide.bgImage) || slide.bgImage,
    subcategories: normalizeSubs(slide.subcategories || []),
  };
}

function sortSlides(list: HeroSlide[]) {
  return [...list].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
}

async function syncFallback() {
  try {
    if (!isMongoConfigured()) return;
    const col = await heroCol();
    const docs = await col.find({}).sort({ displayOrder: 1 }).toArray();
    await writeFallbackHeroSlides(docs.map(toSlide));
  } catch {
    // ignore
  }
}

export async function getHeroSlides(options?: { includeHidden?: boolean }) {
  const includeHidden = Boolean(options?.includeHidden);
  if (!isMongoConfigured()) {
    const fallback = await readFallbackHeroSlides();
    const list = includeHidden ? fallback : fallback.filter((item) => item.visible !== false);
    return sortSlides(list.map((item) => toSlide(item)));
  }
  try {
    const col = await heroCol();
    let docs = await col.find({}).sort({ displayOrder: 1 }).toArray();
    if (docs.length === 0) {
      await ensureMongoSeeded();
      docs = await col.find({}).sort({ displayOrder: 1 }).toArray();
    }
    if (docs.length === 0) {
      const fallback = await readFallbackHeroSlides();
      const list = includeHidden ? fallback : fallback.filter((item) => item.visible !== false);
      return sortSlides(list.map((item) => toSlide(item)));
    }
    const mapped = docs.map(toSlide);
    return sortSlides(includeHidden ? mapped : mapped.filter((item) => item.visible !== false));
  } catch (error) {
    console.error("[hero] getHeroSlides failed:", describeMongoError(error));
    throw error;
  }
}

export async function createHeroSlide(input: HeroSlideInput) {
  const categoryName = input.categoryName.trim();
  const title = input.title.trim() || categoryName;
  if (!categoryName) throw new Error("Category name is required.");

  const col = await heroColReady();
  const existing = await col.find({}, { projection: { displayOrder: 1 } }).toArray();
  const nextOrder =
    typeof input.displayOrder === "number" && Number.isFinite(input.displayOrder)
      ? input.displayOrder
      : existing.reduce((max, item) => Math.max(max, item.displayOrder ?? 0), -1) + 1;

  const doc: HeroSlideDoc = {
    id: randomUUID(),
    title,
    highlight: (input.highlight || "").trim(),
    subtitle: (input.subtitle || "").trim(),
    bgImage: mediaUrl((input.bgImage || "").trim()) || (input.bgImage || "").trim(),
    categoryName,
    categoryLink: (input.categoryLink || "/").trim() || "/",
    tabLabel: (input.tabLabel || categoryName).trim(),
    displayOrder: nextOrder,
    visible: input.visible !== false,
    subcategories: normalizeSubs(input.subcategories),
    updatedAt: new Date().toISOString(),
  };
  await col.insertOne(doc);
  await syncFallback();
  return toSlide(doc);
}

export async function updateHeroSlide(id: string, input: HeroSlideInput) {
  const col = await heroColReady();
  const current = await col.findOne({ id });
  if (!current) return null;

  const next: HeroSlideDoc = {
    ...current,
    title: input.title.trim() || current.title,
    highlight: input.highlight != null ? input.highlight.trim() : current.highlight,
    subtitle: input.subtitle != null ? input.subtitle.trim() : current.subtitle,
    bgImage:
      input.bgImage != null
        ? mediaUrl(input.bgImage.trim()) || input.bgImage.trim() || current.bgImage
        : current.bgImage,
    categoryName: input.categoryName.trim() || current.categoryName,
    categoryLink:
      input.categoryLink != null
        ? input.categoryLink.trim() || current.categoryLink
        : current.categoryLink,
    tabLabel:
      input.tabLabel != null ? input.tabLabel.trim() || current.tabLabel : current.tabLabel,
    visible: input.visible !== false,
    displayOrder:
      typeof input.displayOrder === "number" && Number.isFinite(input.displayOrder)
        ? input.displayOrder
        : (current.displayOrder ?? 0),
    subcategories:
      input.subcategories != null
        ? normalizeSubs(input.subcategories)
        : normalizeSubs(current.subcategories),
    updatedAt: new Date().toISOString(),
  };

  await col.replaceOne({ _id: current._id }, next);
  await syncFallback();
  return toSlide(next);
}

export async function deleteHeroSlide(id: string) {
  const col = await heroColReady();
  const result = await col.deleteOne({ id });
  if (result.deletedCount > 0) await syncFallback();
  return result.deletedCount > 0;
}
