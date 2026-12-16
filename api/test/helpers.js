import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { runMigrations } from "../src/migrate.js";
import { createApp } from "../src/app.js";
import { hashPassword } from "../src/auth.js";

export const config = { jwtSecret: "x".repeat(40), allowedOrigins: ["https://shop.test"], cloudinaryCloud: "democloud" };

/** pglite behind the same db shape the real pool has; one connection, so transactions are queued. */
export async function makeDb() {
  const pg = new PGlite();
  let chain = Promise.resolve();
  const run = (t, p) => (p ? pg.query(t, p) : pg.exec(t).then((r) => r[r.length - 1] || { rows: [] }));
  const db = {
    query: (t, p) => run(t, p),
    exec: (t) => pg.exec(t),
    tx(fn) {
      const next = chain.then(async () => {
        await pg.exec("BEGIN");
        try { const out = await fn({ query: run }); await pg.exec("COMMIT"); return out; }
        catch (e) { await pg.exec("ROLLBACK"); throw e; }
      });
      chain = next.catch(() => {});
      return next;
    },
  };
  await runMigrations(db, path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "migrations"));
  return db;
}

export async function startApp(db) {
  await db.query("INSERT INTO admin_user (email, password_hash) VALUES ($1,$2)", ["owner@test.ng", await hashPassword("correct horse battery")]);
  const server = createApp({ db, config }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, url, body, token) => {
    const res = await fetch(base + url, { method, headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };
  return { call, close: () => server.close() };
}

export const sampleProduct = (over = {}) => ({
  name: "Ada Tote", blurb: "Soft leather tote", details: ["Leather"], category: "bags", priceNaira: 45000,
  images: ["https://res.cloudinary.com/democloud/image/upload/v1/a.jpg"], isNew: true, active: true,
  variants: [{ size: "One size", color: "Cream", stock: 3 }, { size: "One size", color: "Green", stock: 1 }], ...over,
});

export const sampleOrder = (productId, over = {}) => ({
  name: "Ngozi Eze", email: "ngozi@example.com", phone: "08031234567", address: "12 Allen Avenue, Ikeja", city: "Ikeja", state: "Lagos",
  items: [{ productId, size: "One size", color: "Cream", qty: 2 }], ...over,
});
