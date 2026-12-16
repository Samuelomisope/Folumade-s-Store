// Adds six sample products so a new shop is not empty. Skips if any product exists. The owner edits or hides them in the admin page.
import { loadConfig } from "./config.js";
import { createPool } from "./db.js";
import { createProduct } from "./shop.js";

export const SAMPLES = [
  { name: "Ifé structured tote", category: "bags", priceNaira: 68000, isNew: true, blurb: "A roomy tote with a firm base that holds its shape.", details: ["Faux leather with a soft lining", "Inner zip pocket"], variants: [{ size: "One size", color: "Forest", stock: 8 }, { size: "One size", color: "Cream", stock: 5 }] },
  { name: "Zuri mini crossbody", category: "bags", priceNaira: 42000, isNew: false, blurb: "Small enough for the essentials, with an adjustable strap.", details: ["Magnetic flap closure", "Adjustable strap"], variants: [{ size: "One size", color: "Cream", stock: 12 }, { size: "One size", color: "Forest", stock: 6 }] },
  { name: "Amara satin slip dress", category: "clothing", priceNaira: 55000, isNew: true, blurb: "A bias-cut slip dress that falls softly and moves with you.", details: ["Satin with a soft sheen", "Midi length, true to size"], variants: ["S", "M", "L", "XL"].flatMap((size) => [{ size, color: "Forest", stock: 4 }, { size, color: "Ivory", stock: 4 }]) },
  { name: "Rónkẹ linen set", category: "clothing", priceNaira: 72000, isNew: false, blurb: "A relaxed linen shirt and wide-leg trousers, sold together.", details: ["Breathable linen blend", "Machine wash cold"], variants: ["S", "M", "L", "XL"].map((size) => ({ size, color: "Sand", stock: 3 })) },
  { name: "Sadé block-heel sandals", category: "shoes", priceNaira: 48000, isNew: false, blurb: "A 6 cm block heel with a padded footbed.", details: ["Soft padded insole", "Heel height 6 cm"], variants: ["37", "38", "39", "40", "41"].map((size) => ({ size, color: "Cream", stock: 3 })) },
  { name: "Tolá silk scarf", category: "accessories", priceNaira: 18000, isNew: true, blurb: "A printed silk-feel scarf for the neck, hair or bag handle.", details: ["90 cm by 90 cm", "Hand-rolled edges"], variants: [{ size: "One size", color: "Forest", stock: 10 }, { size: "One size", color: "Cream", stock: 10 }] },
].map((p) => ({ images: [], active: true, ...p }));

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  loadConfig();
  const db = createPool(process.env.DATABASE_URL);
  const n = (await db.query("SELECT count(*)::int AS n FROM product")).rows[0].n;
  if (n > 0) console.log("Products already exist, nothing added.");
  else { for (const s of SAMPLES) await createProduct(db, s); console.log(`Added ${SAMPLES.length} sample products.`); }
  await db.end();
}
