import test from "node:test";
import assert from "node:assert/strict";
import { cartReducer, count, detailed, lineKey, naira, sanitize, subtotal } from "./cartLogic.js";

const p = { id: "a", price: 1000, stock: 3 };

test("adds, merges the same variant and caps at stock", () => {
  let items = cartReducer([], { type: "add", product: p, size: "M", color: "Forest" });
  items = cartReducer(items, { type: "add", product: p, size: "M", color: "Forest", qty: 5 });
  assert.equal(items.length, 1);
  assert.equal(items[0].qty, 3);
  items = cartReducer(items, { type: "add", product: p, size: "L", color: "Forest" });
  assert.equal(items.length, 2);
});
test("setQty clamps, and zero removes", () => {
  const key = lineKey("a", "M", "Forest");
  const items = [{ key, id: "a", size: "M", color: "Forest", qty: 2 }];
  assert.equal(cartReducer(items, { type: "setQty", key, qty: 50, max: 4 })[0].qty, 4);
  assert.equal(cartReducer(items, { type: "setQty", key, qty: 0 }).length, 0);
  assert.equal(cartReducer(items, { type: "setQty", key, qty: "abc" }).length, 0);
});
test("remove and clear", () => {
  const items = [{ key: "k", id: "a", size: "M", color: "F", qty: 1 }];
  assert.equal(cartReducer(items, { type: "remove", key: "k" }).length, 0);
  assert.equal(cartReducer(items, { type: "clear" }).length, 0);
});
test("stored data is sanitised", () => {
  assert.deepEqual(sanitize("x"), []);
  const good = { id: "a", size: "M", color: "F", qty: 99 };
  const out = sanitize([good, { id: 1 }, null, { ...good, qty: 0 }]);
  assert.equal(out.length, 1);
  assert.equal(out[0].qty, 10);
});
test("totals ignore products that no longer exist", () => {
  const items = [{ key: "1", id: "a", qty: 2 }, { key: "2", id: "gone", qty: 1 }];
  const lines = detailed(items, (id) => (id === "a" ? p : null));
  assert.equal(lines.length, 1);
  assert.equal(subtotal(lines), 2000);
  assert.equal(count(items), 3);
});
test("naira formats whole amounts", () => {
  assert.equal(naira(68000), "₦68,000");
  assert.equal(naira("x"), "₦0");
});
