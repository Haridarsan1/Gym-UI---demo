import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.ADMIN_DATABASE_URL ?? "postgres://ember_owner:ember_owner_dev@127.0.0.1:54329/ember" },
  strict: true,
  verbose: true,
});
