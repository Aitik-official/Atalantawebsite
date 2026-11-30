/**
 * Applies the requirements from "WEBSITE CHANGS.xlsx" to the catalog data.
 *
 *   node scripts/apply-excel-changes.mjs            -> dry run (prints a report, writes nothing)
 *   node scripts/apply-excel-changes.mjs --apply    -> writes MongoDB + data/*.json fallbacks
 *
 * Safe to run more than once:
 *  - products it creates have fixed slugs/ids and are left alone if they already exist
 *  - updates to existing products merge colours by name and never delete images
 *  - everything it changes is backed up first to scripts/backups/
 *
 * Product photos come from scripts/excel-assets (exported from the Excel file) and are stored in
 * the MongoDB `uploads` collection under fixed ids, so they work immediately without a deploy.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { MongoClient, Binary } = require(path.join(root, "node_modules", "mongodb"));

const APPLY = process.argv.includes("--apply");
const ASSETS = path.join(root, "scripts", "excel-assets");
const MANUFACTURER = "Atlanta Furniture / Atlanta World";

// ---------------------------------------------------------------------------------------------
// Colours (names exactly as written in the Excel; hex values are display swatches only)
// ---------------------------------------------------------------------------------------------
const C = {
  White: { name: "White", hex: "#f4f4f5" },
  Black: { name: "Black", hex: "#1a1a1a" },
  Red: { name: "Red", hex: "#c41e3a" },
  Brown: { name: "Brown", hex: "#6b3e26" },
  "P.Green": { name: "P.Green", hex: "#3aa655" },
  "A.Green": { name: "A.Green", hex: "#9acd32" },
  Wooden: { name: "Wooden", hex: "#8b5a2b" },
  MBG: { name: "MBG", hex: "#d9c3a0" },
  Green: { name: "Green", hex: "#4caf50" },
  Orange: { name: "Orange", hex: "#ea580c" },
  Yellow: { name: "Yellow", hex: "#eab308" },
  Blue: { name: "Blue", hex: "#1e5fd0" },
  "P.Blue": { name: "P.Blue", hex: "#2563eb" },
};
const col = (key, image) => ({ ...C[key], ...(image ? { image } : {}) });
const combo = (name, hex, hex2) => ({ name, hex, hex2 });

const CABINET_COMBOS = [
  combo("BRW / MBG", C.Brown.hex, C.MBG.hex),
  combo("MBG / BRWN", C.MBG.hex, C.Brown.hex),
  combo("GRY / BLACK", "#9ca3af", C.Black.hex),
  combo("RED / BLUE", C.Red.hex, C.Blue.hex),
];

// ---------------------------------------------------------------------------------------------
// Assets -> MongoDB uploads (fixed ids so re-runs do not duplicate)
// ---------------------------------------------------------------------------------------------
function uploadId(stem) {
  const h = crypto.createHash("md5").update(`atlanta-excel:${stem}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}
function assetFile(stem) {
  const file = fs.readdirSync(ASSETS).find((f) => f.replace(/\.[^.]+$/, "") === stem);
  if (!file) throw new Error(`Missing asset for "${stem}" in scripts/excel-assets`);
  return file;
}
function imgUrl(stem) {
  assetFile(stem);
  return `/api/uploads/${uploadId(stem)}`;
}

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------
const lower = (s) => String(s || "").trim().toLowerCase();
const unique = (list) => Array.from(new Set(list.filter(Boolean)));

function mergeColors(existing = [], wanted = []) {
  const out = existing.map((c) => ({ ...c }));
  for (const w of wanted) {
    const hit = out.find((c) => lower(c.name) === lower(w.name));
    if (!hit) {
      out.push({ ...w });
      continue;
    }
    if (!hit.image && w.image) hit.image = w.image;
    if (!hit.hex2 && w.hex2) hit.hex2 = w.hex2;
  }
  return out;
}

const describe = (title, colors, range = "the Atlanta plastic furniture range") => {
  const names = colors.map((c) => c.name);
  const list =
    names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0];
  return `${title} from ${range}.${list ? ` Available in ${list}.` : ""}`;
};

let order = 0;
function newProduct(def) {
  const colors = def.colors || [];
  const gallery = unique([def.image, ...(def.gallery || [])]);
  return {
    id: `xl-${def.slug}`,
    slug: def.slug,
    title: def.title,
    category: "Plastic Furniture",
    subcategory: def.subcategory,
    tags: def.tags || [],
    price: "Price on request",
    priceNumber: 0,
    mrp: "",
    image: def.image,
    gallery,
    inStock: true,
    rating: "5.0",
    reviewsCount: 0,
    warranty: "1 Year Manufacturer Warranty",
    material: "",
    description: def.description || describe(def.title, colors),
    specifications: { Manufacturer: MANUFACTURER, ...(def.specs || {}) },
    colors,
    // Earlier sheet rows get a slightly newer timestamp so they list first.
    createdAt: new Date(Date.now() - order++ * 1000).toISOString(),
  };
}

// ---------------------------------------------------------------------------------------------
// New products from the Excel
// ---------------------------------------------------------------------------------------------
function buildNewProducts() {
  const list = [];

  // Sheet 1 - Plastic chairs
  const vintageColors = [col("White"), col("Black"), col("Brown")];
  list.push({
    slug: "vintage",
    title: "VINTAGE",
    subcategory: "Plastic Chairs",
    image: imgUrl("vintage"),
    colors: vintageColors,
  });
  const spine = [
    ["HD 5001", "hd-5001", ["Brown", "Wooden"]],
    ["HD 5002", "hd-5002", ["Brown", "Wooden"]],
    ["HD 5003", "hd-5003", ["Brown", "Wooden"]],
    ["HD 6001", "hd-6001", ["Brown", "Wooden"]],
    ["MB 7001", "mb-7001", ["Brown", "Wooden", "MBG"]],
    ["MB 7002", "mb-7002", ["Brown", "Wooden", "MBG"]],
  ];
  for (const [model, stem, colours] of spine) {
    const colors = colours.map((n) => col(n));
    list.push({
      slug: `spine-series-${model.toLowerCase().replace(/\s+/g, "-")}`,
      title: `SPINE SERIES ${model}`,
      subcategory: "Plastic Chairs",
      image: imgUrl(stem),
      colors,
      tags: ["Spine Series"],
      specs: { Series: "Spine Series", Model: model },
      description: describe(`Spine Series ${model}`, colors, "the Atlanta Spine Series of plastic chairs"),
    });
  }

  // Sheet 2 - Cabinets and shoe racks
  const sizes = [
    ["2 Feet", "cabinet-2ft"],
    ["3 Feet", "cabinet-3ft"],
    ["4 Feet", "cabinet-4ft"],
    ["5 Feet", "cabinet-5ft"],
    ["6 Feet", "cabinet-6ft"],
  ];
  for (const [size, stem] of sizes) {
    list.push({
      slug: `cabinet-${size.split(" ")[0]}-feet`,
      title: `CABINET ${size.toUpperCase()}`,
      subcategory: "Cabinets",
      image: imgUrl(stem),
      colors: CABINET_COMBOS.map((c) => ({ ...c })),
      specs: { Size: size },
      description: `Atlanta plastic cabinet in ${size} size. Available in four colour combinations: ${CABINET_COMBOS.map((c) => c.name).join(", ")}.`,
    });
  }
  list.push({
    slug: "shoe-rack",
    title: "SHOE RACK",
    subcategory: "Shoe Racks",
    image: imgUrl("shoe-rack"),
    colors: CABINET_COMBOS.map((c) => ({ ...c })),
    description: `Atlanta plastic shoe rack. Available in four colour combinations: ${CABINET_COMBOS.map((c) => c.name).join(", ")}.`,
  });

  // Sheet 3 - Others (Baby Chair is an update to the existing Coral Baby Chair, see below)
  list.push({
    slug: "ct-teatime",
    title: "CT - TEATIME",
    subcategory: "Others",
    image: imgUrl("ct-teatime"),
    colors: [],
    description: "CT - TEATIME from the Atlanta plastic furniture range.",
  });
  const bath = [col("Blue", imgUrl("bath-stool-blue")), col("Red", imgUrl("bath-stool-red")), col("Orange", imgUrl("bath-stool-orange"))];
  list.push({
    slug: "bath-stool",
    title: "BATH STOOL",
    subcategory: "Others",
    image: bath[0].image,
    gallery: bath.map((c) => c.image),
    colors: bath,
  });
  const desk = [col("Green", imgUrl("baby-desk-green")), col("Red", imgUrl("baby-desk-red"))];
  list.push({
    slug: "baby-desk",
    title: "BABY DESK",
    subcategory: "Others",
    image: desk[0].image,
    gallery: desk.map((c) => c.image),
    colors: desk,
  });

  // Sheet 4 - Party halls
  const premiumImages = ["premium-chair-1", "premium-chair-2", "premium-chair-white", "premium-chair-3"].map(imgUrl);
  list.push({
    slug: "premium-chairs",
    title: "PREMIUM CHAIRS",
    subcategory: "Party Halls",
    image: premiumImages[0],
    gallery: premiumImages,
    colors: [combo("Gold / White", "#c9a227", C.White.hex)],
    description: "Premium chairs from the Atlanta party hall range. Available in a Gold / White colour combination.",
  });
  const hd = [col("Green", imgUrl("traditional-hd-green")), col("Red", imgUrl("traditional-hd-red")), col("Yellow", imgUrl("traditional-hd-yellow"))];
  list.push({
    slug: "traditional-chairs-hd",
    title: "TRADITIONAL CHAIRS (HD)",
    subcategory: "Party Halls",
    image: hd[0].image,
    gallery: hd.map((c) => c.image),
    colors: hd,
    specs: { Series: "Traditional (HD)" },
  });
  const reg = [col("Red", imgUrl("traditional-reg-red")), col("White", imgUrl("traditional-reg-white")), col("P.Blue", imgUrl("traditional-reg-blue"))];
  list.push({
    slug: "traditional-chairs-reg",
    title: "TRADITIONAL CHAIRS (REG)",
    subcategory: "Party Halls",
    image: reg[0].image,
    gallery: reg.map((c) => c.image),
    colors: reg,
    specs: { Series: "Traditional (REG)" },
  });

  return list.map(newProduct);
}

// ---------------------------------------------------------------------------------------------
// Transform: takes the current products + categories, returns the updated ones and a change log
// ---------------------------------------------------------------------------------------------
function transform(inProducts, inCategories) {
  const log = [];
  const products = inProducts.map((p) => structuredClone(p));
  const categories = inCategories.map((c) => structuredClone(c));
  const bySlug = (slug) => products.find((p) => p.slug === slug);

  // --- Sheet 1: colour options on existing chairs ---
  const colourUpdates = [
    ["crystal-Mg", ["White", "Black", "Red", "Brown", "P.Green", "A.Green", "Wooden"], "crystal-ref"],
    ["web-MTA", ["Black", "Brown", "P.Green"], "web-ref"],
    ["sapphire-Nw", ["Black", "Brown"], null],
  ];
  for (const [slug, names, refStem] of colourUpdates) {
    const p = bySlug(slug);
    if (!p) {
      log.push(`SKIP  ${slug}: not found`);
      continue;
    }
    const before = JSON.stringify([p.colors, p.gallery]);
    p.colors = mergeColors(p.colors, names.map((n) => col(n)));
    if (refStem) p.gallery = unique([p.image, ...(p.gallery || []), imgUrl(refStem)]);
    if (JSON.stringify([p.colors, p.gallery]) !== before) log.push(`UPDATE ${p.title}: colours -> ${p.colors.map((c) => c.name).join(", ")}`);
  }

  // --- Sheet 3: Baby Chair = existing Coral Baby Chair (avoids a duplicate product) ---
  const baby = bySlug("coral-baby-chair-MTI");
  if (baby) {
    const babyColors = [col("Green", imgUrl("baby-chair-green")), col("Orange", imgUrl("baby-chair-orange")), col("Red", imgUrl("baby-chair-red"))];
    const before = JSON.stringify([baby.subcategory, baby.colors, baby.image, baby.gallery]);
    baby.subcategory = "Others";
    baby.colors = mergeColors(baby.colors, babyColors);
    const oldImage = baby.image;
    if (!babyColors.some((c) => c.image === oldImage)) {
      baby.image = babyColors[0].image;
      baby.gallery = unique([...babyColors.map((c) => c.image), oldImage, ...(baby.gallery || [])]);
    }
    if (JSON.stringify([baby.subcategory, baby.colors, baby.image, baby.gallery]) !== before) {
      log.push(`UPDATE ${baby.title}: moved to Others, colours -> Green, Orange, Red (previous photo kept in gallery)`);
    }
  }

  // --- Sheet 5: merges (products keep their slugs/URLs; only category/subcategory change) ---
  const OF = "Office Furniture";
  const WARD = "Wardrobes & Storage";
  const DESK = "Student Desks & Benches";
  let moved = 0;
  for (const p of products) {
    const cat = p.category;
    const sub = p.subcategory;
    let next = null;
    if (cat === OF && (sub === "Wardrobes" || sub === WARD)) next = [OF, WARD];
    else if (cat === OF && (sub === "Student Desks" || sub === DESK)) next = [OF, DESK];
    else if (cat === "Institutional Furniture" && sub === "Lockers & Storage Units") next = [OF, WARD];
    else if (cat === "Institutional Furniture" && (sub === "Student Benches" || sub === "Student Desks")) next = [OF, DESK];
    if (next && (cat !== next[0] || sub !== next[1])) {
      p.category = next[0];
      p.subcategory = next[1];
      moved++;
    }
  }
  if (moved) log.push(`MERGE ${moved} products moved into Office Furniture > ${WARD} / ${DESK}`);

  // --- New products ---
  for (const np of buildNewProducts()) {
    if (bySlug(np.slug)) {
      log.push(`KEEP  ${np.title}: already exists, left untouched`);
      continue;
    }
    products.push(np);
    log.push(`ADD   ${np.title} [${np.subcategory}] colours: ${np.colors.map((c) => c.name).join(", ") || "-"}`);
  }

  // --- Categories ---
  const find = (slug) => categories.find((c) => c.slug === slug);
  const office = find("office-furniture");
  if (office) {
    const subs = office.subcategories;
    const w = subs.find((s) => s.slug === "wardrobes");
    if (w && (w.name !== WARD || w.filterKey !== WARD)) {
      Object.assign(w, {
        name: WARD,
        filterKey: WARD,
        desc: "Executive CRCA steel wardrobes and almirahs, personal lockers (12/15/18 doors), library, pigeon-hole and file storage cupboards.",
      });
      log.push(`CATEGORY Office Furniture: "Wardrobes" merged with Storage -> "${WARD}"`);
    }
    const s = subs.find((x) => x.slug === "student-desk");
    if (s && (s.name !== DESK || s.filterKey !== DESK)) {
      Object.assign(s, {
        name: DESK,
        filterKey: DESK,
        desc: "Dual student benches, single and dual student desks, and ergonomic study desks.",
      });
      log.push(`CATEGORY Office Furniture: "Student Desk" merged with Student Benches / Student Desk -> "${DESK}"`);
    }
  }

  const inst = find("office-institutional");
  if (inst) {
    const before = inst.subcategories.length;
    inst.subcategories = inst.subcategories.filter((s) => !["student-benches", "student-desk", "storage"].includes(s.slug));
    const desc = "Heavy-gauge CRCA powder-coated computer tables, office desks, institutional visitor chairs, and hostel beds.";
    if (inst.subcategories.length !== before || inst.description !== desc) {
      inst.description = desc;
      log.push(`CATEGORY Office & Institutional: now ${inst.subcategories.map((s) => s.name).join(", ")}`);
    }
  }

  const plastic = find("plastic-furniture");
  if (plastic) {
    const wanted = [
      ["cabinets", "Cabinets", "Plastic cabinets in 2, 3, 4, 5 and 6 feet sizes with multiple colour combinations."],
      ["shoe-racks", "Shoe Racks", "Plastic shoe racks available in multiple colour combinations."],
      ["others", "Others", "CT Teatime table, baby chair, bath stool and baby desk."],
    ];
    for (const [slug, name, desc] of wanted) {
      if (plastic.subcategories.some((s) => s.slug === slug)) continue;
      plastic.subcategories.push({
        id: `plastic-furniture--${slug}`,
        name,
        slug,
        filterKey: name,
        href: `/plastic-furniture/${slug}`,
        desc,
      });
      log.push(`CATEGORY Plastic Furniture: added subcategory "${name}"`);
    }
  }

  return { products, categories, log };
}

// ---------------------------------------------------------------------------------------------
// IO
// ---------------------------------------------------------------------------------------------
function readEnv() {
  const text = fs.readFileSync(path.join(root, ".env.local"), "utf8");
  const get = (k, d) => (text.match(new RegExp(`^${k}=(.*)$`, "m")) || [, d])[1]?.trim().replace(/^["']|["']$/g, "");
  return { uri: get("MONGODB_URI"), db: get("MONGODB_DB", "atlanta") };
}

const strip = (doc) => {
  const { _id, createdAt, updatedAt, ...rest } = doc;
  return rest;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

async function runMongo() {
  const env = readEnv();
  const client = new MongoClient(env.uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(env.db);
  const pCol = db.collection("products");
  const cCol = db.collection("categories");
  const uCol = db.collection("uploads");

  const rawProducts = await pCol.find({}).toArray();
  const rawCategories = await cCol.find({}).toArray();
  const result = transform(rawProducts.map(strip), rawCategories.map(strip));

  console.log(`\n=== MongoDB (${env.db}) ===`);
  result.log.forEach((l) => console.log("  " + l));

  const changedProducts = [];
  const newProducts = [];
  for (const p of result.products) {
    const old = rawProducts.find((r) => r.slug === p.slug);
    if (!old) newProducts.push(p);
    else if (!same(strip(old), p)) changedProducts.push({ old, next: p });
  }
  const changedCategories = [];
  for (const c of result.categories) {
    const old = rawCategories.find((r) => r.slug === c.slug);
    if (old && !same(strip(old), c)) changedCategories.push({ old, next: c });
  }
  console.log(`\n  to create: ${newProducts.length} products | to update: ${changedProducts.length} products, ${changedCategories.length} categories`);

  if (!APPLY) {
    await client.close();
    return;
  }

  // Backup first
  const backupDir = path.join(root, "scripts", "backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupFile = path.join(backupDir, `excel-changes-${stamp}.json`);
  fs.writeFileSync(
    backupFile,
    JSON.stringify(
      {
        note: "Documents as they were before apply-excel-changes.mjs. Restore with replaceOne by slug; delete createdSlugs to undo additions.",
        createdSlugs: newProducts.map((p) => p.slug),
        products: changedProducts.map((x) => x.old),
        categories: changedCategories.map((x) => x.old),
      },
      null,
      2,
    ),
  );
  console.log(`  backup written: ${path.relative(root, backupFile)}`);

  // Images -> uploads
  await uCol.createIndex({ id: 1 }, { unique: true }).catch(() => undefined);
  let uploaded = 0;
  for (const file of fs.readdirSync(ASSETS)) {
    const stem = file.replace(/\.[^.]+$/, "");
    const id = uploadId(stem);
    if (await uCol.findOne({ id }, { projection: { _id: 1 } })) continue;
    const ext = file.split(".").pop().toLowerCase();
    await uCol.insertOne({
      id,
      contentType: ext === "jpg" || ext === "jpeg" ? "image/jpeg" : "image/png",
      data: new Binary(fs.readFileSync(path.join(ASSETS, file))),
      createdAt: new Date().toISOString(),
    });
    uploaded++;
  }
  console.log(`  images stored in uploads: ${uploaded} new`);

  for (const { old, next } of changedProducts) await pCol.replaceOne({ _id: old._id }, { ...next, createdAt: old.createdAt, ...(old.updatedAt ? { updatedAt: old.updatedAt } : {}) });
  for (const p of newProducts) await pCol.insertOne(p);
  for (const { old, next } of changedCategories) await cCol.replaceOne({ _id: old._id }, { ...next, createdAt: old.createdAt });
  console.log("  MongoDB updated.");
  await client.close();
}

function runJson() {
  const pFile = path.join(root, "data", "products.json");
  const cFile = path.join(root, "data", "categories.json");
  const rawP = fs.readFileSync(pFile, "utf8");
  const rawC = fs.readFileSync(cFile, "utf8");
  const result = transform(JSON.parse(rawP), JSON.parse(rawC));
  // The fallback JSON has no createdAt field.
  const outP = JSON.stringify(
    result.products.map(({ createdAt, ...rest }) => rest),
    null,
    2,
  );
  const outC = JSON.stringify(result.categories, null, 2).replace(/\n/g, rawC.includes("\r\n") ? "\r\n" : "\n");
  console.log(`\n=== data/*.json fallback ===\n  products: ${JSON.parse(rawP).length} -> ${result.products.length}`);
  if (APPLY) {
    fs.writeFileSync(pFile, outP);
    fs.writeFileSync(cFile, outC);
    console.log("  fallback JSON updated.");
  }
}

console.log(APPLY ? "APPLY mode" : "DRY RUN (add --apply to write)");
await runMongo();
runJson();
