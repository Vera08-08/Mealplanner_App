import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import type { Db } from "./db.js";

const MIGRATIONS_DIR = join(dirname(fileURLToPath(import.meta.url)), "migrations");

/** Apply any migrations/*.sql files not yet recorded in schema_migrations, in name order. */
export async function migrate(db: Db, log: (msg: string) => void = () => {}): Promise<string[]> {
  const exists = await db.query(
    "SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'schema_migrations'",
  );
  if (!exists.rows.length) {
    await db.query(`CREATE TABLE schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
  }
  const done = new Set((await db.query<{ name: string }>("SELECT name FROM schema_migrations")).rows.map((r) => r.name));
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();

  const applied: string[] = [];
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = await readFile(join(MIGRATIONS_DIR, file), "utf8");
    await db.query(sql);
    await db.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
    log(`Applied migration ${file}`);
    applied.push(file);
  }
  return applied;
}

// `npm run migrate`
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { loadConfig } = await import("./config.js");
  const { createPool } = await import("./db.js");
  const pool = createPool(loadConfig().databaseUrl);
  try {
    const applied = await migrate(pool, console.log);
    console.log(applied.length ? "Database is up to date." : "No new migrations.");
  } finally {
    await pool.end();
  }
}
