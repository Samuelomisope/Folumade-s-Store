import test from "node:test";
import assert from "node:assert/strict";
import { checkCustomer, checkLines, priceOrder, canMove, slugify, orderCode, HttpError } from "../src/rules.js";

const good = { name: "Ngozi Eze", email: "N@Example.com", phone: "0803 123 4567", address: "12 Allen Avenue", city: "Ikeja", state: "Lagos" };

test("customer details are cleaned and checked", () => {
  const c = checkCustomer(good);
  assert.equal(c.email, "n@example.com");
  assert.equal(c.phone, "08031234567");
  for (const bad of [{ name: "A" }, { email: "nope" }, { phone: "12345" }, { address: "short" }, { city: "" }, { state: "Narnia" }]) {
    assert.throws(() => checkCustomer({ ...good, ...bad }), HttpError);
  }
});

test("cart lines merge duplicates and reject junk", () => {
  const l = checkLines([{ productId: "a", size: "M", color: "Red", qty: 2 }, { productId: "a", size: "M", color: "Red", qty: 3 }]);
  assert.deepEqual(l, [{ productId: "a", size: "M", color: "Red", qty: 5 }]);
  assert.throws(() => checkLines([]), HttpError);
  assert.throws(() => checkLines([{ productId: "a", size: "M", color: "Red", qty: 0 }]), HttpError);
  assert.throws(() => checkLines([{ productId: "a", size: "M", color: "Red", qty: 1.5 }]), HttpError);
});

test("prices come from the database values only", () => {
  const found = new Map([["a|M|Red", { product: { id: "p", name: "Bag", price_naira: 1000, active: true }, variant: { id: "v", stock: 5 } }]]);
  const r = priceOrder([{ productId: "a", size: "M", color: "Red", qty: 2 }], found, 500);
  assert.equal(r.subtotal, 2000); assert.equal(r.total, 2500);
  assert.throws(() => priceOrder([{ productId: "a", size: "M", color: "Red", qty: 6 }], found, 0), /Only 5/);
  assert.throws(() => priceOrder([{ productId: "z", size: "M", color: "Red", qty: 1 }], found, 0), HttpError);
});

test("status moves follow the allowed path", () => {
  assert.ok(canMove("pending", "paid")); assert.ok(canMove("paid", "cancelled")); assert.ok(canMove("shipped", "delivered"));
  assert.ok(!canMove("delivered", "pending")); assert.ok(!canMove("cancelled", "paid")); assert.ok(!canMove("shipped", "cancelled"));
});

test("slugs and order codes", () => {
  assert.equal(slugify("Ada's Tote  Bag!"), "ada-s-tote-bag");
  assert.match(orderCode(), /^FS-[A-Z2-9]{6}$/);
});
