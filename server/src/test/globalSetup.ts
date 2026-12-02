import { runMigrations } from "@server/db/migrate";
import { TEST_ADMIN_URL } from "@server/test/dbUrls";

/** Brings `ember_test` up to date once before the suites run. It needs `npm run db:up`. */
export default async function setup(): Promise<void> {
  await runMigrations(TEST_ADMIN_URL);
}
