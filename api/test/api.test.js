import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { makeDb, startApp, sampleProduct, sampleOrder } from "./helpers.js";

let db, api, token;
before(async () => {
  db = await makeDb();
  api = await startApp(db);
  const r = await api.call("POST", "/api/admin/login", { email: "owner@test.ng", password: "correct horse battery" });
  token = r.body.token;
});
after(() => api.close());

test("login rejects wrong details and admin routes need a token", async () => {
  assert.equal((await api.call("POST", "/api/admin/login", { email: "owner@test.ng", password: "wrong" })).status, 401);
  assert.equal((await api.call("POST", "/api/admin/login", { email: "nobody@test.ng", password: "x" })).status, 401);
  assert.ok(token);
  assert.equal((await api.call("GET", "/api/admin/orders")).status, 401);
  assert.equal((await api.call("GET", "/api/admin/orders", null, "garbage")).status, 401);
  assert.equal((await api.call("GET", "/api/admin/me", null, token)).body.email, "owner@test.ng");
});

test("products: create, validate, show in shop, hide when archived", async () => {
  const bad = await api.call("POST", "/api/admin/products", sampleProduct({ images: ["https://evil.example/x.jpg"] }), token);
  assert.equal(bad.status, 400);
  assert.equal((await api.call("POST", "/api/admin/products", sampleProduct({ variants: [] }), token)).status, 400);
  const made = await api.call("POST", "/api/admin/products", sampleProduct(), token);
  assert.equal(made.status, 201);
  const p = made.body.product;
  assert.equal(p.slug, "ada-tote");
  const list = await api.call("GET", "/api/products?category=bags");
  assert.equal(list.body.products.length, 1);
  assert.equal((await api.call("GET", `/api/products/${p.slug}`)).body.product.variants.length, 2);
  assert.equal((await api.call("GET", "/api/products?category=shoes")).body.products.length, 0);
  const upd = await api.call("PUT", `/api/admin/products/${p.id}`, sampleProduct({ priceNaira: 50000, variants: [{ size: "One size", color: "Cream", stock: 9 }] }), token);
  assert.equal(upd.body.product.priceNaira, 50000);
  assert.equal(upd.body.product.variants.length, 1);
  assert.equal((await api.call("PUT", "/api/admin/products/not-a-uuid", sampleProduct(), token)).status, 400);
  await api.call("DELETE", `/api/admin/products/${p.id}`, null, token);
  assert.equal((await api.call("GET", `/api/products/${p.slug}`)).status, 404);
  assert.equal((await api.call("GET", "/api/admin/products", null, token)).body.products.length, 1);
});

test("orders: server prices, stock rules, status machine", async () => {
  const p = (await api.call("POST", "/api/admin/products", sampleProduct({ name: "Zara Dress", category: "clothing", priceNaira: 20000 }), token)).body.product;
  // browser-sent price is ignored
  const o = await api.call("POST", "/api/orders", { ...sampleOrder(p.slug), items: [{ productId: p.slug, size: "One size", color: "Cream", qty: 2, price: 1 }] });
  assert.equal(o.status, 201);
  assert.equal(o.body.order.subtotalNaira, 40000);
  assert.equal(o.body.order.deliveryNaira, 3000);
  assert.equal(o.body.order.totalNaira, 43000);
  // too many
  assert.equal((await api.call("POST", "/api/orders", sampleOrder(p.slug, { items: [{ productId: p.slug, size: "One size", color: "Green", qty: 5 }] }))).status, 409);
  assert.equal((await api.call("POST", "/api/orders", sampleOrder(p.slug, { state: "Narnia" }))).status, 400);
  // pending does not take stock
  let cur = (await api.call("GET", `/api/products/${p.slug}`)).body.product;
  assert.equal(cur.variants.find((v) => v.color === "Cream").stock, 3);

  const full = (await api.call("GET", "/api/admin/orders?status=pending", null, token)).body.orders[0];
  assert.equal((await api.call("PATCH", `/api/admin/orders/${full.id}/status`, { status: "shipped" }, token)).status, 409);
  const paid = await api.call("PATCH", `/api/admin/orders/${full.id}/status`, { status: "paid" }, token);
  assert.equal(paid.body.order.status, "paid");
  cur = (await api.call("GET", `/api/products/${p.slug}`)).body.product;
  assert.equal(cur.variants.find((v) => v.color === "Cream").stock, 1);
  // cancel paid order puts stock back
  await api.call("PATCH", `/api/admin/orders/${full.id}/status`, { status: "cancelled" }, token);
  cur = (await api.call("GET", `/api/products/${p.slug}`)).body.product;
  assert.equal(cur.variants.find((v) => v.color === "Cream").stock, 3);
  assert.equal((await api.call("PATCH", `/api/admin/orders/${full.id}/status`, { status: "paid" }, token)).status, 409);
  const detail = await api.call("GET", `/api/admin/orders/${full.id}`, null, token);
  assert.equal(detail.body.order.items[0].qty, 2);
});

test("two pending orders cannot both be paid beyond stock", async () => {
  const p = (await api.call("POST", "/api/admin/products", sampleProduct({ name: "Rare Scarf", variants: [{ size: "One size", color: "Cream", stock: 2 }] }), token)).body.product;
  const a = (await api.call("POST", "/api/orders", sampleOrder(p.slug))).body.order;
  const b = (await api.call("POST", "/api/orders", sampleOrder(p.slug))).body.order;
  const all = (await api.call("GET", "/api/admin/orders?status=pending", null, token)).body.orders;
  const ids = [a.code, b.code].map((c) => all.find((o) => o.code === c).id);
  assert.equal((await api.call("PATCH", `/api/admin/orders/${ids[0]}/status`, { status: "paid" }, token)).status, 200);
  const second = await api.call("PATCH", `/api/admin/orders/${ids[1]}/status`, { status: "paid" }, token);
  assert.equal(second.status, 409);
});

test("delivery fees and summary", async () => {
  const fees = (await api.call("GET", "/api/delivery-fees")).body.fees;
  assert.equal(fees.length, 37);
  const up = await api.call("PUT", "/api/admin/delivery-fees", { fees: [{ state: "Lagos", feeNaira: 2500 }] }, token);
  assert.equal(up.body.fees.find((f) => f.state === "Lagos").feeNaira, 2500);
  assert.equal((await api.call("PUT", "/api/admin/delivery-fees", { fees: [{ state: "Lagos", feeNaira: -1 }] }, token)).status, 400);
  const s = await api.call("GET", "/api/admin/summary", null, token);
  assert.equal(s.status, 200);
  assert.ok("counts" in s.body && Array.isArray(s.body.lowStock));
});

test("sample products pass the shop's own validation", async () => {
  const { SAMPLES } = await import("../src/seed-samples.js");
  const { parse, productSchema, imagePrefixes } = await import("../src/validate.js");
  for (const s of SAMPLES) parse(productSchema(imagePrefixes({ cloudinaryCloud: "democloud" })), s);
  assert.equal(SAMPLES.length, 6);
});

test("discount codes: owner creates, customer quote and order, cancel frees the use", async () => {
  const p = (await api.call("POST", "/api/admin/products", sampleProduct({ name: "Promo Bag", priceNaira: 10000, variants: [{ size: "One size", color: "Cream", stock: 20 }] }), token)).body.product;
  assert.equal((await api.call("POST", "/api/admin/discount-codes", { code: "x", kind: "percent", value: 10 }, token)).status, 400);
  assert.equal((await api.call("POST", "/api/admin/discount-codes", { code: "BIG", kind: "percent", value: 95 }, token)).status, 400);
  const made = await api.call("POST", "/api/admin/discount-codes", { code: "welcome10", kind: "percent", value: 10, minSubtotalNaira: 15000, maxUses: 1 }, token);
  assert.equal(made.status, 201); assert.equal(made.body.code.code, "WELCOME10");
  assert.equal((await api.call("POST", "/api/admin/discount-codes", { code: "WELCOME10", kind: "fixed", value: 500 }, token)).status, 409);
  const items = [{ productId: p.slug, size: "One size", color: "Cream", qty: 2 }];
  const q = await api.call("POST", "/api/orders/quote", { items, state: "Lagos", discountCode: " welcome10 " });
  assert.deepEqual([q.body.quote.subtotalNaira, q.body.quote.discountNaira, q.body.quote.deliveryNaira, q.body.quote.totalNaira], [20000, 2000, 2500, 20500]);
  assert.equal((await api.call("POST", "/api/orders/quote", { items: [{ ...items[0], qty: 1 }], state: "Lagos", discountCode: "WELCOME10" })).status, 400);
  assert.equal((await api.call("POST", "/api/orders/quote", { items, state: "Lagos", discountCode: "NOPE" })).status, 400);
  const o = await api.call("POST", "/api/orders", { ...sampleOrder(p.slug), items, discountCode: "WELCOME10" });
  assert.equal(o.status, 201); assert.equal(o.body.order.totalNaira, 20500);
  // the only use is taken
  assert.equal((await api.call("POST", "/api/orders", { ...sampleOrder(p.slug), items, discountCode: "WELCOME10" })).status, 400);
  const row = (await api.call("GET", "/api/admin/orders?status=pending", null, token)).body.orders.find((x) => x.code === o.body.order.code);
  assert.equal(row.discountNaira, 2000);
  await api.call("PATCH", `/api/admin/orders/${row.id}/status`, { status: "cancelled" }, token);
  const codes = (await api.call("GET", "/api/admin/discount-codes", null, token)).body.codes;
  assert.equal(codes[0].usedCount, 0);
  assert.equal((await api.call("POST", "/api/orders", { ...sampleOrder(p.slug), items, discountCode: "WELCOME10" })).status, 201);
  // switch it off
  const off = await api.call("PUT", `/api/admin/discount-codes/${codes[0].id}`, { code: "WELCOME10", kind: "percent", value: 10, active: false }, token);
  assert.equal(off.body.code.active, false);
  assert.equal((await api.call("POST", "/api/orders/quote", { items, state: "Lagos", discountCode: "WELCOME10" })).status, 400);
});

test("login is rate limited after repeated wrong passwords", async () => {
  let last;
  for (let i = 0; i < 7; i++) last = await api.call("POST", "/api/admin/login", { email: "owner@test.ng", password: "bad" + i });
  assert.equal(last.status, 429);
});

