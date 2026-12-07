import { randomUUID } from "crypto";
import {
  formatPrice,
  normalizeSubcategories,
  parsePrice,
  slugify,
  sortByDisplayOrder,
  uniqueSlug,
} from "./catalog-helpers";
import type {
  CategoryInput,
  ProductInput,
  ProductItem,
  StoredCategory,
} from "./catalog-types";
import {
  readFallbackCategories,
  readFallbackProducts,
  writeFallbackCategories,
  writeFallbackProducts,
} from "./json-store";
import { ensureMongoSeeded } from "./mongo-seed";
import { mediaUrl, withProductMedia } from "./media";
import {
  describeMongoError,
  getCollection,
  isMongoConfigured,
  stripMongoId,
} from "./mongodb";
import { normalizeProductColors } from "./product-colors";

type ProductDoc = ProductItem & { createdAt: string; updatedAt?: string };
type CategoryDoc = StoredCategory & { createdAt: string; updatedAt?: string };

async function productsCol() {
  return getCollection<ProductDoc>("products");
}

async function categoriesCol() {
  return getCollection<CategoryDoc>("categories");
}

async function productsColReady() {
  await ensureMongoSeeded();
  return productsCol();
}

async function categoriesColReady() {
  await ensureMongoSeeded();
  return categoriesCol();
}

function displayPrice(value?: string, fallback = 0) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return fallback ? formatPrice(fallback) : "";
  if (trimmed.includes("₹")) return trimmed;
  // Keep text-only prices such as "Price on request" instead of turning them into ₹0.
  if (!/\d/.test(trimmed)) return trimmed;
  return formatPrice(parsePrice(trimmed));
}

function toProduct(doc: ProductDoc): ProductItem {
  const { createdAt: _createdAt, ...product } = stripMongoId(doc);
  return withProductMedia({
    ...(product as ProductItem),
    colors: normalizeProductColors((product as ProductItem).colors),
  });
}

function toCategory(doc: CategoryDoc): StoredCategory {
  const { createdAt: _createdAt, ...category } = stripMongoId(doc);
  return {
    ...(category as StoredCategory),
    image: mediaUrl((category as StoredCategory).image),
  };
}

export async function getProducts(): Promise<ProductItem[]> {
  // Only use the bundled JSON when Mongo is not configured. If Mongo is configured
  // but fails, throw — silently returning stale JSON made admin edits look like
  // they "reverted" after every refresh on the live site.
  if (!isMongoConfigured()) {
    return readFallbackProducts();
  }
  try {
    const col = await productsCol();
    let docs = await col.find({}).sort({ createdAt: -1 }).toArray();
    if (docs.length === 0) {
      await ensureMongoSeeded();
      docs = await col.find({}).sort({ createdAt: -1 }).toArray();
    }
    if (docs.length === 0) return readFallbackProducts();
    return docs.map(toProduct);
  } catch (error) {
    console.error("[catalog] getProducts failed:", describeMongoError(error));
    throw error;
  }
}

export async function getCategories(): Promise<StoredCategory[]> {
  if (!isMongoConfigured()) {
    return readFallbackCategories();
  }
  try {
    const col = await categoriesCol();
    let docs = await col.find({}).sort({ createdAt: 1 }).toArray();
    if (docs.length === 0) {
      await ensureMongoSeeded();
      docs = await col.find({}).sort({ createdAt: 1 }).toArray();
    }
    if (docs.length === 0) return readFallbackCategories();
    return sortByDisplayOrder(docs.map(toCategory));
  } catch (error) {
    console.error("[catalog] getCategories failed:", describeMongoError(error));
    throw error;
  }
}

async function syncProductFallback() {
  try {
    if (!isMongoConfigured()) return;
    const col = await productsCol();
    const docs = await col.find({}).sort({ createdAt: -1 }).toArray();
    await writeFallbackProducts(docs.map(toProduct));
  } catch {
    // ignore
  }
}

async function syncCategoryFallback() {
  try {
    if (!isMongoConfigured()) return;
    const col = await categoriesCol();
    const docs = await col.find({}).sort({ createdAt: 1 }).toArray();
    await writeFallbackCategories(docs.map(toCategory));
  } catch {
    // ignore
  }
}

export async function createProduct(input: ProductInput) {
  const col = await productsColReady();
  const title = input.title.trim();
  if (!title) throw new Error("Product title is required.");
  const category = input.category.trim();
  if (!category) throw new Error("Product category is required.");

  const existing = await col.find({}, { projection: { slug: 1 } }).toArray();
  const slug = uniqueSlug(
    slugify(input.slug || title),
    existing.map((product) => product.slug),
  );
  const priceNumber = input.priceNumber ?? parsePrice(input.price);
  const image = input.image?.trim() ?? "";
  const gallery = (input.gallery || []).map((item) => item.trim()).filter(Boolean);
  if (image && !gallery.includes(image)) gallery.unshift(image);

  const product: ProductDoc = {
    id: randomUUID(),
    slug,
    title,
    category,
    subcategory: (input.subcategory || "").trim(),
    tags: (input.tags || []).map((tag) => tag.trim()).filter(Boolean),
    price: displayPrice(input.price, priceNumber),
    priceNumber,
    mrp: displayPrice(input.mrp),
    image,
    gallery,
    inStock: input.inStock ?? true,
    rating: input.rating?.trim() || "5.0",
    reviewsCount: input.reviewsCount ?? 0,
    warranty: input.warranty?.trim() || "1 Year Manufacturer Warranty",
    material: input.material?.trim() || "",
    description: input.description?.trim() || "",
    specifications: input.specifications || {},
    colors: normalizeProductColors(input.colors),
    createdAt: new Date().toISOString(),
  };

  await col.insertOne(product);
  await syncProductFallback();
  return toProduct(product);
}

export async function updateProduct(id: string, input: ProductInput) {
  const col = await productsColReady();
  const current = await col.findOne({ $or: [{ id }, { slug: id }] });
  if (!current) return null;

  const title = input.title.trim() || current.title;
  const category = input.category.trim() || current.category;
  const priceNumber = input.priceNumber ?? parsePrice(input.price ?? current.price);
  // Keep the existing image when the form sends an empty string.
  const image = (input.image ?? current.image)?.trim() || current.image;
  const gallery = (input.gallery || current.gallery || [])
    .map((item) => item.trim())
    .filter(Boolean);
  if (image && !gallery.includes(image)) gallery.unshift(image);

  const next: ProductDoc = {
    ...current,
    title,
    category,
    subcategory: (input.subcategory ?? current.subcategory).trim(),
    tags: (input.tags ?? current.tags).map((tag) => tag.trim()).filter(Boolean),
    price: input.price != null ? displayPrice(input.price, priceNumber) : current.price,
    priceNumber,
    mrp: input.mrp != null ? displayPrice(input.mrp) : current.mrp,
    image,
    gallery,
    inStock: input.inStock ?? current.inStock,
    rating: input.rating?.trim() || current.rating,
    reviewsCount: input.reviewsCount ?? current.reviewsCount,
    warranty: input.warranty?.trim() || current.warranty,
    material: input.material?.trim() ?? current.material,
    description: input.description?.trim() ?? current.description,
    specifications: input.specifications ?? current.specifications,
    colors:
      input.colors != null ? normalizeProductColors(input.colors) : current.colors || [],
    createdAt: current.createdAt,
    updatedAt: new Date().toISOString(),
  };

  await col.replaceOne({ _id: current._id }, next);
  await syncProductFallback();
  return toProduct(next);
}

export async function deleteProduct(id: string) {
  const col = await productsColReady();
  const result = await col.deleteOne({ $or: [{ id }, { slug: id }] });
  if (result.deletedCount > 0) await syncProductFallback();
  return result.deletedCount > 0;
}

export async function bulkDeleteProducts(ids: string[]) {
  const uniqueIds = Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
  if (uniqueIds.length === 0) return { deleted: 0 };

  const col = await productsColReady();
  const result = await col.deleteMany({
    $or: [{ id: { $in: uniqueIds } }, { slug: { $in: uniqueIds } }],
  });
  if (result.deletedCount > 0) await syncProductFallback();
  return { deleted: result.deletedCount ?? 0 };
}

export async function bulkTransferProducts(
  ids: string[],
  category: string,
  subcategory = "",
) {
  const uniqueIds = Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
  const nextCategory = category.trim();
  if (uniqueIds.length === 0) throw new Error("Select at least one product.");
  if (!nextCategory) throw new Error("Target category is required.");

  const col = await productsColReady();
  const result = await col.updateMany(
    { $or: [{ id: { $in: uniqueIds } }, { slug: { $in: uniqueIds } }] },
    {
      $set: {
        category: nextCategory,
        subcategory: subcategory.trim(),
        updatedAt: new Date().toISOString(),
      },
    },
  );
  if ((result.modifiedCount ?? 0) > 0 || (result.matchedCount ?? 0) > 0) {
    await syncProductFallback();
  }
  return {
    matched: result.matchedCount ?? 0,
    modified: result.modifiedCount ?? 0,
  };
}

export async function createCategory(input: CategoryInput) {
  const col = await categoriesColReady();
  const name = input.name.trim();
  if (!name) throw new Error("Category name is required.");

  const existing = await col.find({}, { projection: { slug: 1 } }).toArray();
  const slug = uniqueSlug(
    slugify(input.slug || name),
    existing.map((category) => category.slug),
  );
  const href = input.href?.trim() || `/catalog/${slug}`;
  const existingOrders = await col.find({}, { projection: { displayOrder: 1 } }).toArray();
  const nextOrder =
    typeof input.displayOrder === "number" && Number.isFinite(input.displayOrder)
      ? input.displayOrder
      : existingOrders.reduce((max, item) => Math.max(max, item.displayOrder ?? 0), -1) + 1;

  const category: CategoryDoc = {
    id: randomUUID(),
    name,
    navLabel: (input.navLabel || name).trim().toUpperCase(),
    shortName: (input.shortName || name).trim(),
    slug,
    href,
    categoryKey: (input.categoryKey || name).trim(),
    description: input.description?.trim() || "",
    image: input.image?.trim() || "",
    badge: input.badge?.trim() || "New Collection",
    visible: input.visible !== false,
    displayOrder: nextOrder,
    subcategories: [],
    createdAt: new Date().toISOString(),
  };
  category.subcategories = normalizeSubcategories(category, input.subcategories);

  await col.insertOne(category);
  await syncCategoryFallback();
  return toCategory(category);
}

export async function updateCategory(id: string, input: CategoryInput) {
  const col = await categoriesColReady();
  const current = await col.findOne({ $or: [{ id }, { slug: id }] });
  if (!current) return null;

  const name = input.name.trim() || current.name;
  const next: CategoryDoc = {
    ...current,
    name,
    navLabel: (input.navLabel || current.navLabel || name).trim().toUpperCase(),
    shortName: (input.shortName || current.shortName || name).trim(),
    categoryKey: (input.categoryKey || current.categoryKey).trim(),
    description: input.description?.trim() ?? current.description,
    image: input.image?.trim() ?? current.image,
    badge: input.badge?.trim() ?? current.badge,
    href: input.href?.trim() || current.href,
    visible: input.visible !== false,
    displayOrder:
      typeof input.displayOrder === "number" && Number.isFinite(input.displayOrder)
        ? input.displayOrder
        : (current.displayOrder ?? 0),
    subcategories: current.subcategories,
  };
  next.subcategories = normalizeSubcategories(next, input.subcategories ?? current.subcategories);

  await col.replaceOne({ _id: current._id }, next);
  await syncCategoryFallback();
  return toCategory(next);
}

export async function deleteCategory(id: string) {
  const categories = await categoriesColReady();
  const target = await categories.findOne({ $or: [{ id }, { slug: id }] });
  if (!target) return { ok: false as const, error: "Category not found." };

  const products = await productsCol();
  const used = await products.countDocuments({
    category: { $regex: `^${escapeRegex(target.categoryKey)}$`, $options: "i" },
  });
  if (used > 0) {
    return {
      ok: false as const,
      error: `Move or delete ${used} product${used === 1 ? "" : "s"} in this category first.`,
    };
  }

  await categories.deleteOne({ _id: target._id });
  await syncCategoryFallback();
  return { ok: true as const };
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
