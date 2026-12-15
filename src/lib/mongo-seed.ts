import {
  readFallbackCategories,
  readFallbackEnquiries,
  readFallbackHeroSlides,
  readFallbackProducts,
  readFallbackTestimonials,
} from "./json-store";
import { getCollection, isMongoConfigured } from "./mongodb";

let seedPromise: Promise<void> | null = null;

export async function ensureMongoSeeded() {
  if (!isMongoConfigured()) return;
  if (!seedPromise) {
    seedPromise = seedIfEmpty().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  await seedPromise;
}

async function seedIfEmpty() {
  const products = await getCollection("products");
  const categories = await getCollection("categories");
  const enquiries = await getCollection("enquiries");
  const testimonials = await getCollection("testimonials");
  const heroSlides = await getCollection("hero_slides");

  await Promise.all([
    products.createIndex({ id: 1 }, { unique: true }),
    products.createIndex({ slug: 1 }, { unique: true }),
    categories.createIndex({ id: 1 }, { unique: true }),
    categories.createIndex({ slug: 1 }, { unique: true }),
    enquiries.createIndex({ id: 1 }, { unique: true }),
    enquiries.createIndex({ createdAt: -1 }),
    testimonials.createIndex({ id: 1 }, { unique: true }),
    testimonials.createIndex({ displayOrder: 1 }),
    heroSlides.createIndex({ id: 1 }, { unique: true }),
    heroSlides.createIndex({ displayOrder: 1 }),
  ]);

  const [productCount, categoryCount, enquiryCount, testimonialCount, heroCount] =
    await Promise.all([
      products.countDocuments(),
      categories.countDocuments(),
      enquiries.countDocuments(),
      testimonials.countDocuments(),
      heroSlides.countDocuments(),
    ]);

  if (productCount === 0) {
    const seed = await readFallbackProducts();
    if (seed.length) {
      await products.insertMany(
        seed.map((item) => ({
          ...item,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })),
      );
    }
  }

  if (categoryCount === 0) {
    const seed = await readFallbackCategories();
    if (seed.length) await categories.insertMany(seed);
  }

  if (enquiryCount === 0) {
    const seed = await readFallbackEnquiries();
    if (seed.length) await enquiries.insertMany(seed);
  }

  if (testimonialCount === 0) {
    const seed = await readFallbackTestimonials();
    if (seed.length) {
      await testimonials.insertMany(
        seed.map((item, index) => ({
          ...item,
          visible: item.visible !== false,
          displayOrder: item.displayOrder ?? index,
          createdAt: item.createdAt || new Date().toISOString(),
        })),
      );
    }
  }

  if (heroCount === 0) {
    const seed = await readFallbackHeroSlides();
    if (seed.length) {
      await heroSlides.insertMany(
        seed.map((item, index) => ({
          ...item,
          visible: item.visible !== false,
          displayOrder: item.displayOrder ?? index,
          updatedAt: new Date().toISOString(),
        })),
      );
    }
  }
}
