import { readdir, readFile } from "node:fs/promises";
import { pool, transaction } from "./db.ts";

try {
  const migrations = new URL("../migrations/", import.meta.url);
  await transaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(471629)");
    await client.query(
      "CREATE TABLE IF NOT EXISTS schema_migration (filename text PRIMARY KEY)",
    );
    for (const filename of (await readdir(migrations))
      .filter((name) => /^\d+_\w+\.sql$/.test(name))
      .sort()) {
      const applied = await client.query(
        "SELECT 1 FROM schema_migration WHERE filename=$1",
        [filename],
      );
      if (applied.rowCount) continue;
      await client.query(await readFile(new URL(filename, migrations), "utf8"));
      await client.query("INSERT INTO schema_migration VALUES ($1)", [
        filename,
      ]);
      console.log("Applied", filename);
    }
  });
} finally {
  await pool().end();
}
