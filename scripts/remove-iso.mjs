// Removes "ISO" claims from product data (Mongo + fallback JSON files).
//   - specifications: drops any row whose value mentions ISO (e.g. Certification)
//   - tags: drops tags that mention ISO (e.g. "ISO Certified")
//   - any other text field that mentions ISO is only REPORTED, never rewritten
// Dry run by default. Use --apply to write. Changed docs are backed up first.
import { MongoClient } from "mongodb";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apply = process.argv.includes("--apply");
const ISO = /\bISO\b/;

const env = fs.readFileSync(path.join(root, ".env.local"), "utf8");
const uri = (env.match(/^MONGODB_URI=(.*)$/m) || [])[1]?.trim().replace(/^["']|["']$/g, "");

/** Pure + idempotent. Returns { product, changes, leftovers }. */
export function clean(product) {
  const changes = [];
  const next = { ...product };

  if (product.specifications && typeof product.specifications === "object") {
    const specs = {};
    for (const [k, v] of Object.entries(product.specifications)) {
      if (ISO.test(String(v)) || ISO.test(k)) changes.push(`spec ${k}`);
      else specs[k] = v;
    }
    next.specifications = specs;
  }
  if (Array.isArray(product.tags)) {
    const tags = product.tags.filter((t) => !ISO.test(String(t)));
    if (tags.length !== product.tags.length) changes.push("tags");
    next.tags = tags;
  }

  const leftovers = [];
  for (const [k, v] of Object.entries(next)) {
    if (k === "_id") continue;
    if (ISO.test(JSON.stringify(v))) leftovers.push(k);
  }
  return { product: next, changes, leftovers };
}

function report(label, products) {
  let changed = 0;
  const left = new Map();
  for (const p of products) {
    const r = clean(p);
    if (r.changes.length) changed++;
    for (const f of r.leftovers) left.set(f, (left.get(f) || 0) + 1);
  }
  console.log(`${label}: ${changed}/${products.length} products change`);
  if (left.size) console.log(`  still mention ISO after cleaning (fields):`, Object.fromEntries(left));
}

// ---- JSON fallbacks ----
const jsonFiles = ["data/products.json", "src/data/atlanta-furniture.json"].map((f) => path.join(root, f));
for (const file of jsonFiles) {
  const raw = fs.readFileSync(file, "utf8");
  const list = JSON.parse(raw);
  report(path.relative(root, file), list);
  if (apply) {
    const out = list.map((p) => clean(p).product);
    const eol = raw.includes("\r\n") ? "\r\n" : "\n";
    let text = JSON.stringify(out, null, 2).replace(/\n/g, eol);
    if (raw.endsWith("\n")) text += eol;
    fs.writeFileSync(file, text);
  }
}

// ---- Mongo ----
const client = await MongoClient.connect(uri);
try {
  const col = client.db("atlanta").collection("products");
  const docs = await col.find({}).toArray();
  report("mongo products", docs);
  if (apply) {
    const touched = docs.filter((d) => clean(d).changes.length);
    const dir = path.join(root, "scripts", "backups");
    fs.mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    fs.writeFileSync(path.join(dir, `remove-iso-${stamp}.json`), JSON.stringify(touched, null, 2));
    for (const d of touched) {
      const { product } = clean(d);
      await col.updateOne(
        { _id: d._id },
        { $set: { specifications: product.specifications, tags: product.tags, updatedAt: new Date().toISOString() } },
      );
    }
    console.log(`mongo: updated ${touched.length} products (backup written)`);
  }
} finally {
  await client.close();
}
console.log(apply ? "APPLIED" : "dry run only (use --apply)");
