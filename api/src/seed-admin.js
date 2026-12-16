// Creates or updates the owner's login. Reads ADMIN_EMAIL and ADMIN_PASSWORD from the environment, so the password never sits in code or chat.
import { loadConfig } from "./config.js";
import { createPool } from "./db.js";
import { hashPassword } from "./auth.js";

const config = loadConfig();
if (!config.adminEmail || config.adminPassword.length < 12) throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters.");
const db = createPool(config.databaseUrl);
await db.query(
  "INSERT INTO admin_user (email, password_hash) VALUES ($1,$2) ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash",
  [config.adminEmail, await hashPassword(config.adminPassword)],
);
console.log(`Owner login ready for ${config.adminEmail}`);
await db.end();
