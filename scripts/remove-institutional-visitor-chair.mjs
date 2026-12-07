/**
 * Remove Visitor Chair from Office & Institutional and move its products
 * into Office Furniture > Visitor Chairs.
 *
 *   node scripts/remove-institutional-visitor-chair.mjs
 *   node scripts/remove-institutional-visitor-chair.mjs --apply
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

function writeJson(rel, data) {
  fs.writeFileSync(path.join(root, rel), `${JSON.stringify(data, null, 2)}\n`, "utf8");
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

  const institutional = await categories.findOne({ slug: "office-institutional" });
  if (!institutional) throw new Error("Office & Institutional not found");

  const before = (institutional.subcategories || []).map((s) => s.slug);
  const nextSubs = (institutional.subcategories || []).filter(
    (s) => s.slug !== "visitor-chair" && s.filterKey !== "Institutional Visitor Chairs",
  );
  console.log("Before subs:", before);
  console.log("After subs:", nextSubs.map((s) => s.slug));

  const toMove = await products
    .find({
      category: { $regex: "^Institutional Furniture$", $options: "i" },
      subcategory: { $regex: "^Institutional Visitor Chairs$", $options: "i" },
    })
    .toArray();
  console.log(`Products to move to Office Furniture > Visitor Chairs: ${toMove.length}`);
  for (const p of toMove) console.log(`  - ${p.title}`);

  if (!APPLY) {
    console.log("\nDry run only. Re-run with --apply to write.");
    await client.close();
    return;
  }

  await categories.updateOne(
    { id: institutional.id },
    {
      $set: {
        subcategories: nextSubs.map((sub, index) => ({
          ...sub,
          displayOrder: typeof sub.displayOrder === "number" ? sub.displayOrder : index,
          visible: sub.visible !== false,
        })),
        updatedAt: new Date().toISOString(),
      },
    },
  );

  if (toMove.length > 0) {
    await products.updateMany(
      { id: { $in: toMove.map((p) => p.id) } },
      {
        $set: {
          category: "Office Furniture",
          subcategory: "Visitor Chairs",
          updatedAt: new Date().toISOString(),
        },
      },
    );
  }

  const strip = (doc) => {
    const { _id, createdAt, updatedAt, ...rest } = doc;
    return rest;
  };
  const freshCats = await categories.find({}).sort({ displayOrder: 1, createdAt: 1 }).toArray();
  const freshProducts = await products.find({}).sort({ createdAt: -1 }).toArray();
  writeJson("data/categories.json", freshCats.map(strip));
  writeJson("data/products.json", freshProducts.map(strip));
  console.log("Done.");
  await client.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
