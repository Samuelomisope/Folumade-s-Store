import test from "node:test";
import assert from "node:assert/strict";
import { fromApi, stockFor } from "./catalogue.js";

const api = { slug: "ada-tote", name: "Ada Tote", category: "bags", priceNaira: 45000, blurb: "b", details: ["d"], isNew: true, images: ["https://res.cloudinary.com/x/a.jpg"],
  variants: [{ size: "S", color: "Forest", stock: 2 }, { size: "M", color: "Forest", stock: 0 }, { size: "S", color: "Cream", stock: 4 }] };

test("API products map to the storefront shape", () => {
  const p = fromApi(api);
  assert.equal(p.id, "ada-tote"); assert.equal(p.price, 45000); assert.equal(p.stock, 6);
  assert.deepEqual(p.sizes, ["S", "M"]); assert.deepEqual(p.colors, ["Forest", "Cream"]);
  assert.equal(p.image, api.images[0]); assert.equal(p.tone, "moss");
});

test("stock is per size and colour", () => {
  const p = fromApi(api);
  assert.equal(stockFor(p, "S", "Cream"), 4); assert.equal(stockFor(p, "M", "Forest"), 0); assert.equal(stockFor(p, "M", "Cream"), 0);
  assert.equal(stockFor(p, "", ""), 6);
});
