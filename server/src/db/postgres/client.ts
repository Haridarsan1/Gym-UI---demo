import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";

export type Db = NodePgDatabase;
/** What a repository runs its queries on: always a transaction, so the gym setting is in force for every statement. */
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
/** Runs `fn` inside one transaction that has the gym set. */
export type Run = <T>(fn: (tx: Tx) => Promise<T>) => Promise<T>;

export interface PgClient {
  db: Db;
  pool: pg.Pool;
  close(): Promise<void>;
}

/** A connection pool for one database role. The server connects as `ember_app` (row-level security applies); a test harness may also connect as the owner to seed. */
export function connect(connectionString: string, max = 10): PgClient {
  const pool = new pg.Pool({ connectionString, max });
  return { db: drizzle(pool), pool, close: () => pool.end() };
}

/**
 * Opens a transaction and sets `app.gym_id` for it, before anything else runs. `set_config(name, value, true)` is `SET LOCAL` with a bound parameter
 * (`SET LOCAL` itself takes none): the setting lasts until this transaction ends and cannot leak to the next user of the pooled connection.
 */
export async function withGym<T>(db: Db, gymId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.gym_id', ${gymId}, true)`);
    return fn(tx);
  });
}
