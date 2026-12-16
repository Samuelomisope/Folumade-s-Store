import test from "node:test";
import assert from "node:assert/strict";
import { productJsonLd } from "./seo.js";

test("product data: price in naira, stock decides availability", () => {
  const ld = productJsonLd({ id: "ada", name: "Ada Tote", blurb: "b", price: 45000, stock: 2, images: ["https://x/a.jpg"] });
  assert.equal(ld.offers.priceCurrency, "NGN"); assert.equal(ld.offers.price, "45000");
  assert.match(ld.offers.availability, /InStock/); assert.deepEqual(ld.image, ["https://x/a.jpg"]);
  assert.match(productJsonLd({ id: "a", name: "n", blurb: "", price: 1, stock: 0 }).offers.availability, /OutOfStock/);
  assert.equal(productJsonLd(null), null);
});
