import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

/** Applies each migrations/*.sql file once, in name order. Safe to run on every deploy. */
export async function runMigrations(db, dir) {
  await db.exec("CREATE TABLE IF NOT EXISTS schema_migration (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const done = new Set((await db.query("SELECT name FROM schema_migration")).rows.map((r) => r.name));
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  const applied = [];
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = await readFile(path.join(dir, file), "utf8");
    try {
      await db.tx(async (c) => {
        await c.query(sql);
        await c.query("INSERT INTO schema_migration (name) VALUES ($1)", [file]);
      });
    } catch (error) {
      throw new Error(`Migration ${file} failed: ${error.message}`);
    }
    applied.push(file);
  }
  return applied;
}
