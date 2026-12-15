import { randomUUID } from "crypto";
import type { Testimonial, TestimonialInput } from "./catalog-types";
import { readFallbackTestimonials, writeFallbackTestimonials } from "./json-store";
import { ensureMongoSeeded } from "./mongo-seed";
import {
  describeMongoError,
  getCollection,
  isMongoConfigured,
  stripMongoId,
} from "./mongodb";

type TestimonialDoc = Testimonial;

async function testimonialsCol() {
  return getCollection<TestimonialDoc>("testimonials");
}

async function testimonialsColReady() {
  await ensureMongoSeeded();
  return testimonialsCol();
}

function toTestimonial(doc: TestimonialDoc): Testimonial {
  return stripMongoId(doc) as Testimonial;
}

function clampRating(value: number | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value)) return 5;
  return Math.min(5, Math.max(1, Math.round(value)));
}

function sortTestimonials(list: Testimonial[]) {
  return [...list].sort(
    (a, b) =>
      (a.displayOrder ?? 0) - (b.displayOrder ?? 0) ||
      String(a.createdAt).localeCompare(String(b.createdAt)),
  );
}

async function syncFallback() {
  try {
    if (!isMongoConfigured()) return;
    const col = await testimonialsCol();
    const docs = await col.find({}).sort({ displayOrder: 1, createdAt: 1 }).toArray();
    await writeFallbackTestimonials(docs.map(toTestimonial));
  } catch {
    // ignore read-only hosts
  }
}

export async function getTestimonials(options?: { includeHidden?: boolean }) {
  const includeHidden = Boolean(options?.includeHidden);
  if (!isMongoConfigured()) {
    const fallback = await readFallbackTestimonials();
    const list = includeHidden ? fallback : fallback.filter((item) => item.visible !== false);
    return sortTestimonials(list);
  }
  try {
    const col = await testimonialsCol();
    let docs = await col.find({}).sort({ displayOrder: 1, createdAt: 1 }).toArray();
    if (docs.length === 0) {
      await ensureMongoSeeded();
      docs = await col.find({}).sort({ displayOrder: 1, createdAt: 1 }).toArray();
    }
    if (docs.length === 0) {
      const fallback = await readFallbackTestimonials();
      const list = includeHidden ? fallback : fallback.filter((item) => item.visible !== false);
      return sortTestimonials(list);
    }
    const mapped = docs.map(toTestimonial);
    return sortTestimonials(
      includeHidden ? mapped : mapped.filter((item) => item.visible !== false),
    );
  } catch (error) {
    console.error("[testimonials] getTestimonials failed:", describeMongoError(error));
    throw error;
  }
}

export async function createTestimonial(input: TestimonialInput) {
  const quote = input.quote.trim();
  const author = input.author.trim();
  if (!quote) throw new Error("Testimonial quote is required.");
  if (!author) throw new Error("Author name is required.");

  const col = await testimonialsColReady();
  const existing = await col.find({}, { projection: { displayOrder: 1 } }).toArray();
  const nextOrder =
    typeof input.displayOrder === "number" && Number.isFinite(input.displayOrder)
      ? input.displayOrder
      : existing.reduce((max, item) => Math.max(max, item.displayOrder ?? 0), -1) + 1;

  const doc: TestimonialDoc = {
    id: randomUUID(),
    quote,
    author,
    role: (input.role || "").trim(),
    company: (input.company || "").trim(),
    rating: clampRating(input.rating),
    visible: input.visible !== false,
    displayOrder: nextOrder,
    createdAt: new Date().toISOString(),
  };
  await col.insertOne(doc);
  await syncFallback();
  return toTestimonial(doc);
}

export async function updateTestimonial(id: string, input: TestimonialInput) {
  const col = await testimonialsColReady();
  const current = await col.findOne({ id });
  if (!current) return null;

  const next: TestimonialDoc = {
    ...current,
    quote: input.quote.trim() || current.quote,
    author: input.author.trim() || current.author,
    role: input.role != null ? input.role.trim() : current.role,
    company: input.company != null ? input.company.trim() : current.company,
    rating: input.rating != null ? clampRating(input.rating) : current.rating,
    visible: input.visible !== false,
    displayOrder:
      typeof input.displayOrder === "number" && Number.isFinite(input.displayOrder)
        ? input.displayOrder
        : (current.displayOrder ?? 0),
    updatedAt: new Date().toISOString(),
  };

  await col.replaceOne({ _id: current._id }, next);
  await syncFallback();
  return toTestimonial(next);
}

export async function deleteTestimonial(id: string) {
  const col = await testimonialsColReady();
  const result = await col.deleteOne({ id });
  if (result.deletedCount > 0) await syncFallback();
  return result.deletedCount > 0;
}
