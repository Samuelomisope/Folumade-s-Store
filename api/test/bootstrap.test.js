import test from "node:test";
import assert from "node:assert/strict";
import { ensureAdmin, ensureSamples } from "../src/bootstrap.js";
import { verifyPassword } from "../src/auth.js";
import { makeDb } from "./helpers.js";

const quiet = { log() {}, warn() {} };

test("owner login is created, left alone, and reset when the password variable changes", async () => {
  const db = await makeDb();
  const cfg = { adminEmail: "owner@shop.ng", adminPassword: "a long password 1" };
  assert.equal(await ensureAdmin(db, { adminEmail: "", adminPassword: "" }, quiet), "skipped");
  assert.equal(await ensureAdmin(db, { ...cfg, adminPassword: "short" }, quiet), "too-short");
  assert.equal(await ensureAdmin(db, cfg, quiet), "created");
  assert.equal(await ensureAdmin(db, cfg, quiet), "unchanged");
  assert.equal(await ensureAdmin(db, { ...cfg, adminPassword: "another long pass 2" }, quiet), "updated");
  const rows = (await db.query("SELECT password_hash FROM admin_user")).rows;
  assert.equal(rows.length, 1);
  assert.ok(await verifyPassword("another long pass 2", rows[0].password_hash));
  assert.ok(!(await verifyPassword("a long password 1", rows[0].password_hash)));
});

test("sample products are added once, only when asked", async () => {
  const db = await makeDb();
  assert.equal(await ensureSamples(db, false, quiet), "skipped");
  assert.equal(await ensureSamples(db, true, quiet), "added");
  assert.equal(await ensureSamples(db, true, quiet), "exists");
  assert.equal((await db.query("SELECT count(*)::int AS n FROM product")).rows[0].n, 6);
});
