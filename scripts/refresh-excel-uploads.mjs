/**
 * Re-uploads every scripts/excel-assets file into MongoDB `uploads`, replacing
 * the existing binary for the same fixed upload id. Use after upscaling assets.
 *
 *   node scripts/refresh-excel-uploads.mjs
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { Binary } from "mongodb";

const require = createRequire(import.meta.url);
const { MongoClient } = require("mongodb");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = path.join(root, "scripts", "excel-assets");

const env = fs.readFileSync(path.join(root, ".env.local"), "utf8");
const uri = (env.match(/^MONGODB_URI=(.*)$/m) || [])[1]?.trim().replace(/^["']|["']$/g, "");

function uploadId(stem) {
  const h = crypto.createHash("md5").update(`atlanta-excel:${stem}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

const client = await MongoClient.connect(uri);
try {
  const col = client.db("atlanta").collection("uploads");
  const files = fs.readdirSync(ASSETS).filter((f) => /\.(png|jpe?g)$/i.test(f));
  let n = 0;
  for (const file of files) {
    const stem = file.replace(/\.[^.]+$/, "");
    const id = uploadId(stem);
    const ext = file.split(".").pop().toLowerCase();
    const contentType = ext === "jpg" || ext === "jpeg" ? "image/jpeg" : "image/png";
    const data = new Binary(fs.readFileSync(path.join(ASSETS, file)));
    await col.updateOne(
      { id },
      {
        $set: {
          id,
          contentType,
          data,
          updatedAt: new Date().toISOString(),
        },
        $setOnInsert: { createdAt: new Date().toISOString() },
      },
      { upsert: true },
    );
    n++;
    console.log(` refreshed ${stem} (${Math.round(data.length() / 1024)} KB)`);
  }
  console.log(`done: ${n} uploads refreshed`);
} finally {
  await client.close();
}
