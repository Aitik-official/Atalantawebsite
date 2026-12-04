/**
 * Appends ?v=2 to every /api/uploads/... URL on products so browsers stop
 * serving the old tiny Excel thumbnails that were cached as immutable.
 *
 *   node scripts/bust-upload-cache.mjs [--apply]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apply = process.argv.includes("--apply");
const VERSION = "2";
const RE = /(\/api\/uploads\/[0-9a-f-]{36})(?:\?[^"'\s]*)?/gi;

function versioned(url) {
  if (typeof url !== "string" || !url.includes("/api/uploads/")) return url;
  return url.replace(RE, `$1?v=${VERSION}`);
}

function bumpProduct(product) {
  const next = { ...product };
  let changed = false;
  const before = JSON.stringify([product.image, product.gallery, product.colors]);
  next.image = versioned(product.image);
  if (Array.isArray(product.gallery)) next.gallery = product.gallery.map(versioned);
  if (Array.isArray(product.colors)) {
    next.colors = product.colors.map((c) => ({ ...c, image: c.image ? versioned(c.image) : c.image }));
  }
  const after = JSON.stringify([next.image, next.gallery, next.colors]);
  if (before !== after) changed = true;
  return { product: next, changed };
}

const env = fs.readFileSync(path.join(root, ".env.local"), "utf8");
const uri = (env.match(/^MONGODB_URI=(.*)$/m) || [])[1]?.trim().replace(/^["']|["']$/g, "");

// JSON fallbacks
for (const rel of ["data/products.json", "src/data/atlanta-furniture.json"]) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) continue;
  const raw = fs.readFileSync(file, "utf8");
  const list = JSON.parse(raw);
  let n = 0;
  const out = list.map((p) => {
    const r = bumpProduct(p);
    if (r.changed) n++;
    return r.product;
  });
  console.log(`${rel}: ${n}/${list.length} products need cache-bust`);
  if (apply && n) {
    const eol = raw.includes("\r\n") ? "\r\n" : "\n";
    let text = JSON.stringify(out, null, 2).replace(/\n/g, eol);
    if (raw.endsWith("\n")) text += eol;
    fs.writeFileSync(file, text);
  }
}

const client = await MongoClient.connect(uri);
try {
  const col = client.db("atlanta").collection("products");
  const docs = await col.find({}).toArray();
  let n = 0;
  for (const d of docs) {
    const { product, changed } = bumpProduct(d);
    if (!changed) continue;
    n++;
    if (apply) {
      await col.updateOne(
        { _id: d._id },
        {
          $set: {
            image: product.image,
            gallery: product.gallery,
            colors: product.colors,
            updatedAt: new Date().toISOString(),
          },
        },
      );
    }
  }
  console.log(`mongo: ${n}/${docs.length} products ${apply ? "updated" : "would update"}`);
} finally {
  await client.close();
}
console.log(apply ? "APPLIED" : "dry run only (use --apply)");
