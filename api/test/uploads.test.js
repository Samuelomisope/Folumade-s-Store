import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createR2, sniffImage } from "../src/storage.js";
import { hashPassword } from "../src/auth.js";
import { makeDb, sampleProduct } from "./helpers.js";

const r2cfg = { accountId: "acct123", accessKeyId: "AKIAFAKEFAKEFAKE", secretAccessKey: "fake-secret-for-tests-only", bucket: "folumade", publicUrl: "https://img.shop.test" };
const cfg = { jwtSecret: "x".repeat(40), allowedOrigins: [], cloudinaryCloud: "", r2: r2cfg };
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(40, 1)]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40, 1)]);

let db, server, base, token, puts;
const fakeR2 = async (req) => { puts.push({ url: req.url, auth: req.headers.get("authorization"), type: req.headers.get("content-type"), size: (await req.arrayBuffer()).byteLength }); return { ok: true }; };

before(async () => {
  db = await makeDb(); puts = [];
  await db.query("INSERT INTO admin_user (email, password_hash) VALUES ($1,$2)", ["owner@test.ng", await hashPassword("correct horse battery")]);
  server = createApp({ db, config: cfg, storage: createR2(r2cfg, fakeR2) }).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  const r = await fetch(base + "/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "owner@test.ng", password: "correct horse battery" }) });
  token = (await r.json()).token;
});
after(() => server.close());

const up = (body, type, tok = token) => fetch(base + "/api/admin/uploads", { method: "POST", headers: { "content-type": type, ...(tok ? { authorization: `Bearer ${tok}` } : {}) }, body });

test("file type comes from the bytes, not the label", () => {
  assert.equal(sniffImage(JPEG).ext, "jpg"); assert.equal(sniffImage(PNG).ext, "png");
  assert.equal(sniffImage(Buffer.from("<svg onload=alert(1)></svg>")), null);
  assert.equal(sniffImage(Buffer.from("MZ" + "x".repeat(40))), null);
});

test("owner uploads a photo: signed PUT to the bucket, public link back", async () => {
  const r = await up(JPEG, "image/jpeg");
  assert.equal(r.status, 201);
  const { url } = await r.json();
  assert.match(url, /^https:\/\/img\.shop\.test\/products\/[0-9a-f-]+\.jpg$/);
  assert.match(puts[0].url, /^https:\/\/acct123\.r2\.cloudflarestorage\.com\/folumade\/products\/.+\.jpg$/);
  assert.match(puts[0].auth, /^AWS4-HMAC-SHA256 /);
  assert.equal(puts[0].type, "image/jpeg"); assert.equal(puts[0].size, JPEG.length);
  assert.ok(!JSON.stringify(puts).includes("fake-secret-for-tests-only"));
});

test("uploads need a sign-in and a real image of allowed size", async () => {
  assert.equal((await up(JPEG, "image/jpeg", "")).status, 401);
  assert.equal((await up(JPEG, "image/jpeg", "garbage")).status, 401);
  assert.equal((await up(Buffer.from("<svg></svg>" + " ".repeat(30)), "image/png")).status, 415); // labelled PNG but not a PNG
  assert.equal((await up("hello", "text/plain")).status, 415);
  assert.equal((await up(Buffer.alloc(5 * 1024 * 1024 + 10, 1), "image/jpeg")).status, 413);
  const before = puts.length;
  assert.equal((await up(PNG, "image/png")).status, 201);
  assert.equal(puts.length, before + 1);
});

test("products accept R2 photo links and still reject foreign ones", async () => {
  const call = (body) => fetch(base + "/api/admin/products", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  assert.equal((await call(sampleProduct({ images: ["https://img.shop.test/products/a.jpg"] }))).status, 201);
  assert.equal((await call(sampleProduct({ name: "Other", images: ["https://evil.example/a.jpg"] }))).status, 400);
  assert.equal((await call(sampleProduct({ name: "Sneaky", images: ["https://img.shop.test.evil.com/a.jpg"] }))).status, 400);
});

test("without R2 settings the upload endpoint says so", async () => {
  const s = createApp({ db, config: { ...cfg, r2: {} } }).listen(0);
  const b = `http://127.0.0.1:${s.address().port}`;
  const tok = (await (await fetch(b + "/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "owner@test.ng", password: "correct horse battery" }) })).json()).token;
  const r = await fetch(b + "/api/admin/uploads", { method: "POST", headers: { "content-type": "image/jpeg", authorization: `Bearer ${tok}` }, body: JPEG });
  assert.equal(r.status, 503);
  s.close();
});
