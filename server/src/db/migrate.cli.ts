import { loadConfig } from "@server/config/env";
import { runMigrations } from "@server/db/migrate";

await runMigrations(loadConfig().adminDatabaseUrl);
console.log("Migrations applied.");
