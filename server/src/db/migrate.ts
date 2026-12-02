import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const FOLDER = fileURLToPath(new URL("../../drizzle", import.meta.url));

/** Applies every migration in `server/drizzle` that has not run yet. Connect as the owner role: it creates the tables and the policies. */
export async function runMigrations(adminDatabaseUrl: string): Promise<void> {
  const pool = new pg.Pool({ connectionString: adminDatabaseUrl, max: 1 });
  try {
    await migrate(drizzle(pool), { migrationsFolder: FOLDER });
  } finally {
    await pool.end();
  }
}
