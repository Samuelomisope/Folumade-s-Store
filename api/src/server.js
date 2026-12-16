import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "./config.js";
import { createPool } from "./db.js";
import { runMigrations } from "./migrate.js";
import { createApp } from "./app.js";
import { ensureAdmin, ensureSamples } from "./bootstrap.js";

const config = loadConfig();
if (!config.databaseUrl) throw new Error("DATABASE_URL is not set.");
const db = createPool(config.databaseUrl);
const applied = await runMigrations(db, path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "migrations"));
if (applied.length) console.log("Applied migrations:", applied.join(", "));
await ensureAdmin(db, config);
await ensureSamples(db, process.env.SEED_SAMPLES === "true");
createApp({ db, config }).listen(config.port, () => console.log(`Folumade's Store API listening on ${config.port}`));
