import { hashPassword, verifyPassword } from "./auth.js";
import { createProduct } from "./shop.js";
import { SAMPLES } from "./seed-samples.js";

/** Makes sure the owner login matches ADMIN_EMAIL and ADMIN_PASSWORD. Changing the password variable resets the password on the next start. */
export async function ensureAdmin(db, config, log = console) {
  if (!config.adminEmail || !config.adminPassword) return "skipped";
  if (config.adminPassword.length < 12) { log.warn("ADMIN_PASSWORD is shorter than 12 characters, so the owner login was not created."); return "too-short"; }
  const row = (await db.query("SELECT id, password_hash FROM admin_user WHERE email = $1", [config.adminEmail])).rows[0];
  if (!row) {
    await db.query("INSERT INTO admin_user (email, password_hash) VALUES ($1,$2)", [config.adminEmail, await hashPassword(config.adminPassword)]);
    log.log(`Owner login created for ${config.adminEmail}`);
    return "created";
  }
  if (await verifyPassword(config.adminPassword, row.password_hash)) return "unchanged";
  await db.query("UPDATE admin_user SET password_hash = $2 WHERE id = $1", [row.id, await hashPassword(config.adminPassword)]);
  log.log(`Owner password updated for ${config.adminEmail}`);
  return "updated";
}

/** Adds the six sample products once, only when SEED_SAMPLES=true and the shop has no products. */
export async function ensureSamples(db, enabled, log = console) {
  if (!enabled) return "skipped";
  if ((await db.query("SELECT count(*)::int AS n FROM product")).rows[0].n > 0) return "exists";
  for (const s of SAMPLES) await createProduct(db, s);
  log.log(`Added ${SAMPLES.length} sample products.`);
  return "added";
}
