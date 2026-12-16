import path from "node:path";
import { fileURLToPath } from "node:url";
import { createPool } from "./db.js";
import { runMigrations } from "./migrate.js";

const db = createPool(process.env.DATABASE_URL);
const applied = await runMigrations(db, path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "migrations"));
console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Database is up to date.");
await db.end();
