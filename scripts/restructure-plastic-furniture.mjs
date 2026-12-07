/**
 * Restructure Plastic Furniture subcategories + set displayOrder/visible.
 *
 * Target navbar order:
 *   1. Plastic Chairs
 *   2. Cabinets & Shoe Racks  (merged; keeps /plastic-furniture/cabinets)
 *   3. Party Halls
 *   4. Others                (includes former Dining Tables + Stools)
 *
 * Also assigns displayOrder on all top-level categories for navbar sequencing.
 *
 *   node scripts/restructure-plastic-furniture.mjs           -> dry run
 *   node scripts/restructure-plastic-furniture.mjs --apply   -> write Mongo + JSON fallbacks
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { MongoClient } = require(path.join(root, "node_modules", "mongodb"));

const APPLY = process.argv.includes("--apply");

function loadEnv() {
  const envPath = path.join(root, ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

function lower(s) {
  return String(s || "").trim().toLowerCase();
}

function writeJson(rel, data) {
  const file = path.join(root, rel);
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  console.log(`Wrote ${rel}`);
}

async function main() {
  loadEnv();
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB || "atlanta";
  if (!uri) throw new Error("MONGODB_URI missing");

  const client = await MongoClient.connect(uri);
  const db = client.db(dbName);
  const categories = db.collection("categories");
  const products = db.collection("products");

  const allCats = await categories.find({}).toArray();
  const plastic = allCats.find((c) => lower(c.slug) === "plastic-furniture");
  if (!plastic) throw new Error("Plastic Furniture category not found");

  const beforeSubs = plastic.subcategories.map((s) => ({
    name: s.name,
    slug: s.slug,
    filterKey: s.filterKey,
  }));
  console.log("Before subcategories:", beforeSubs);

  const bySlug = Object.fromEntries(
    (plastic.subcategories || []).map((s) => [lower(s.slug), s]),
  );

  const chairs = bySlug["plastic-chairs"];
  const cabinets = bySlug["cabinets"];
  const shoeRacks = bySlug["shoe-racks"];
  const partyHalls = bySlug["party-halls"];
  const others = bySlug["others"];
  const dining = bySlug["dining-tables"];
  const stools = bySlug["stools"];

  if (!chairs || !cabinets || !partyHalls || !others) {
    throw new Error("Expected plastic-chairs, cabinets, party-halls, others to exist");
  }

  const mergedCabinets = {
    ...cabinets,
    name: "Cabinets & Shoe Racks",
    filterKey: "Cabinets & Shoe Racks",
    slug: "cabinets",
    href: "/plastic-furniture/cabinets",
    desc:
      cabinets.desc ||
      "Plastic cabinets and shoe racks in multiple sizes and colour combinations.",
    visible: true,
    displayOrder: 1,
  };

  const nextSubs = [
    {
      ...chairs,
      name: "Plastic Chairs",
      filterKey: chairs.filterKey || "Plastic Chairs",
      slug: "plastic-chairs",
      href: "/plastic-furniture/plastic-chairs",
      visible: true,
      displayOrder: 0,
    },
    mergedCabinets,
    {
      ...partyHalls,
      name: "Party Halls",
      filterKey: partyHalls.filterKey || "Party Halls",
      slug: "party-halls",
      href: "/plastic-furniture/party-halls",
      visible: true,
      displayOrder: 2,
    },
    {
      ...others,
      name: "Others",
      filterKey: "Others",
      slug: "others",
      href: "/plastic-furniture/others",
      desc:
        "Dining tables, stools, teatime tables, baby chairs, bath stools and utility pieces.",
      visible: true,
      displayOrder: 3,
    },
  ];

  // Product remaps within Plastic Furniture
  const subcategoryRemap = {
    cabinets: "Cabinets & Shoe Racks",
    "shoe racks": "Cabinets & Shoe Racks",
    "shoe-racks": "Cabinets & Shoe Racks",
    "dining tables": "Others",
    "dining-tables": "Others",
    stools: "Others",
    others: "Others",
  };

  const plasticProducts = await products
    .find({ category: { $regex: `^${plastic.categoryKey}$`, $options: "i" } })
    .toArray();

  const productUpdates = [];
  for (const product of plasticProducts) {
    const key = lower(product.subcategory);
    const nextSub =
      subcategoryRemap[key] ||
      (key.includes("shoe")
        ? "Cabinets & Shoe Racks"
        : key.includes("cabinet")
          ? "Cabinets & Shoe Racks"
          : key.includes("dining") || key.includes("stool")
            ? "Others"
            : null);
    if (nextSub && product.subcategory !== nextSub) {
      productUpdates.push({ id: product.id, from: product.subcategory, to: nextSub, title: product.title });
    }
  }

  console.log(`Product subcategory moves: ${productUpdates.length}`);
  for (const item of productUpdates) {
    console.log(`  - ${item.title}: "${item.from}" -> "${item.to}"`);
  }
  console.log("After subcategories:", nextSubs.map((s) => ({ name: s.name, slug: s.slug, order: s.displayOrder })));

  // Top-level category display order (navbar sequence)
  const categoryOrder = [
    "plastic-furniture",
    "office-furniture",
    "office-institutional",
    "waste-management",
  ];

  const categoryPatches = allCats.map((cat) => {
    const orderIdx = categoryOrder.indexOf(lower(cat.slug));
    const displayOrder = orderIdx >= 0 ? orderIdx : 99;
    const patch = {
      visible: cat.visible !== false,
      displayOrder,
      subcategories: lower(cat.slug) === "plastic-furniture" ? nextSubs : (cat.subcategories || []).map((sub, index) => ({
        ...sub,
        visible: sub.visible !== false,
        displayOrder: typeof sub.displayOrder === "number" ? sub.displayOrder : index,
      })),
    };
    return { id: cat.id, slug: cat.slug, patch };
  });

  if (!APPLY) {
    console.log("\nDry run only. Re-run with --apply to write changes.");
    await client.close();
    return;
  }

  for (const { id, patch } of categoryPatches) {
    await categories.updateOne({ id }, { $set: { ...patch, updatedAt: new Date().toISOString() } });
  }
  console.log(`Updated ${categoryPatches.length} categories`);

  for (const item of productUpdates) {
    await products.updateOne(
      { id: item.id },
      { $set: { subcategory: item.to, updatedAt: new Date().toISOString() } },
    );
  }
  console.log(`Updated ${productUpdates.length} products`);

  // Refresh JSON fallbacks
  const freshCats = await categories.find({}).sort({ displayOrder: 1, createdAt: 1 }).toArray();
  const freshProducts = await products.find({}).sort({ createdAt: -1 }).toArray();
  const strip = (doc) => {
    const { _id, createdAt, updatedAt, ...rest } = doc;
    return rest;
  };
  writeJson("data/categories.json", freshCats.map(strip));
  writeJson("data/products.json", freshProducts.map(strip));

  // Keep atlanta-furniture.json in sync if present
  const atlantaPath = path.join(root, "data", "atlanta-furniture.json");
  if (fs.existsSync(atlantaPath)) {
    const bundle = JSON.parse(fs.readFileSync(atlantaPath, "utf8"));
    bundle.categories = freshCats.map(strip);
    bundle.products = freshProducts.map(strip);
    writeJson("data/atlanta-furniture.json", bundle);
  }

  console.log("Done.");
  await client.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
