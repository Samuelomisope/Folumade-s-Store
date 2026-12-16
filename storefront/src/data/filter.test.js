import test from "node:test";
import assert from "node:assert/strict";
import { filterProducts, toneForColor } from "./filter.js";
import { products } from "./products.js";

test("filters by category and sorts", () => {
  assert.ok(filterProducts(products, "bags", "new").every((p) => p.category === "bags"));
  const low = filterProducts(products, "", "low").map((p) => p.price);
  assert.deepEqual(low, [...low].sort((a, b) => a - b));
  const high = filterProducts(products, "", "high").map((p) => p.price);
  assert.deepEqual(high, [...high].sort((a, b) => b - a));
  assert.equal(filterProducts(products, "", "new").length, products.length);
});
test("colours map to picture tones", () => {
  assert.equal(toneForColor("Forest", "sand"), "moss");
  assert.equal(toneForColor("Ivory", "sand"), "cream");
  assert.equal(toneForColor("Purple", "sand"), "sand");
});
