import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import path from "node:path";
import { createApp } from "../src/app.js";
import { createMailer } from "../src/mail.js";
import { createPaystack, validSignature } from "../src/paystack.js";
import { hashPassword } from "../src/auth.js";
import { makeDb, sampleProduct, sampleOrder } from "./helpers.js";

const SECRET = "sk_test_fake_secret_for_tests_only";
const cfg = { jwtSecret: "x".repeat(40), allowedOrigins: [], cloudinaryCloud: "democloud", paystackSecret: SECRET, siteUrl: "https://shop.test", adminEmail: "owner@test.ng" };

let db, server, call, token, tx, sent;
const fakeFetch = async (url, init) => {
  if (url.includes("resend.com")) { sent.push(JSON.parse(init.body)); return { ok: true, json: async () => ({}) }; }
  if (url.endsWith("/transaction/initialize")) { const b = JSON.parse(init.body); tx = { reference: b.reference, amount: b.amount }; return { ok: true, json: async () => ({ status: true, data: { authorization_url: "https://checkout.paystack.test/abc", reference: b.reference } }) }; }
  if (url.includes("/transaction/verify/")) return { ok: true, json: async () => ({ status: true, data: { status: "success", currency: "NGN", amount: tx.amount, reference: tx.reference } }) };
  throw new Error("unexpected " + url);
};

before(async () => {
  db = await makeDb(); sent = [];
  await db.query("INSERT INTO admin_user (email, password_hash) VALUES ($1,$2)", ["owner@test.ng", await hashPassword("correct horse battery")]);
  const mailer = createMailer({ apiKey: "re_fake", from: "shop@test.ng", ownerEmail: "owner@test.ng", fetchImpl: fakeFetch, log: { error() {} } });
  server = createApp({ db, config: cfg, paystack: createPaystack(SECRET, fakeFetch), mailer }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  call = async (method, url, body, tok, headers = {}, raw) => {
    const res = await fetch(base + url, { method, headers: { "content-type": "application/json", ...(tok ? { authorization: `Bearer ${tok}` } : {}), ...headers }, body: raw ?? (body ? JSON.stringify(body) : undefined) });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };
  token = (await call("POST", "/api/admin/login", { email: "owner@test.ng", password: "correct horse battery" })).body.token;
});
after(() => server.close());

const sign = (raw) => createHmac("sha512", SECRET).update(raw).digest("hex");

test("signature check", () => {
  const raw = Buffer.from('{"a":1}');
  assert.ok(validSignature(raw, sign(raw), SECRET));
  assert.ok(!validSignature(raw, sign(Buffer.from("other")), SECRET));
  assert.ok(!validSignature(raw, "zz", SECRET));
  assert.ok(!validSignature(raw, "", SECRET));
});

test("pay → webhook marks the order paid once, takes stock, sends emails", async () => {
  const p = (await call("POST", "/api/admin/products", sampleProduct({ name: "Pay Bag", priceNaira: 10000, variants: [{ size: "One size", color: "Cream", stock: 5 }] }), token)).body.product;
  const order = (await call("POST", "/api/orders", sampleOrder(p.slug, { items: [{ productId: p.slug, size: "One size", color: "Cream", qty: 2 }] }))).body.order;
  assert.equal((await call("POST", "/api/orders/pay", { code: order.code, email: "wrong@example.com" })).status, 404);
  const pay = await call("POST", "/api/orders/pay", { code: order.code, email: "ngozi@example.com" });
  assert.equal(pay.status, 200); assert.match(pay.body.url, /^https:\/\/checkout/);
  assert.equal(tx.amount, order.totalNaira * 100);

  const evt = JSON.stringify({ event: "charge.success", data: { reference: tx.reference } });
  assert.equal((await call("POST", "/api/webhooks/paystack", null, null, {}, evt)).status, 401);
  assert.equal((await call("POST", "/api/webhooks/paystack", null, null, { "x-paystack-signature": "00" }, evt)).status, 401);
  const ok = await call("POST", "/api/webhooks/paystack", null, null, { "x-paystack-signature": sign(evt) }, evt);
  assert.equal(ok.status, 200);
  assert.equal((await call("GET", `/api/orders/lookup?code=${order.code}&email=ngozi@example.com`)).body.order.status, "paid");
  assert.equal((await call("GET", `/api/orders/lookup?code=${order.code}&email=other@example.com`)).status, 404);
  assert.equal((await call("GET", `/api/products/${p.slug}`)).body.product.variants[0].stock, 3);
  await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual(sent.map((m) => m.to[0]).sort(), ["ngozi@example.com", "owner@test.ng"]);
  // the same webhook again changes nothing
  await call("POST", "/api/webhooks/paystack", null, null, { "x-paystack-signature": sign(evt) }, evt);
  assert.equal((await call("GET", `/api/products/${p.slug}`)).body.product.variants[0].stock, 3);
  assert.equal((await call("POST", "/api/orders/pay", { code: order.code, email: "ngozi@example.com" })).status, 409);
});

test("a webhook whose amount does not match the order is ignored", async () => {
  const p = (await call("POST", "/api/admin/products", sampleProduct({ name: "Cheap Bag", priceNaira: 5000, variants: [{ size: "One size", color: "Cream", stock: 5 }] }), token)).body.product;
  const order = (await call("POST", "/api/orders", sampleOrder(p.slug))).body.order;
  await call("POST", "/api/orders/pay", { code: order.code, email: "ngozi@example.com" });
  tx.amount = 100; // Paystack would report a smaller amount
  const evt = JSON.stringify({ event: "charge.success", data: { reference: tx.reference } });
  await call("POST", "/api/webhooks/paystack", null, null, { "x-paystack-signature": sign(evt) }, evt);
  assert.equal((await call("GET", `/api/orders/lookup?code=${order.code}&email=ngozi@example.com`)).body.order.status, "pending");
});

test("without a Paystack key, payment is reported as unavailable", async () => {
  const s = createApp({ db, config: { ...cfg, paystackSecret: "" } }).listen(0);
  const r = await fetch(`http://127.0.0.1:${s.address().port}/api/payments/enabled`);
  assert.equal((await r.json()).enabled, false);
  const w = await fetch(`http://127.0.0.1:${s.address().port}/api/webhooks/paystack`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  assert.equal(w.status, 401);
  s.close();
});
