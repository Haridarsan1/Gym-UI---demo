import { defineConfig } from "vitest/config";
import { fileURLToPath, URL } from "node:url";
import { sharedAliases } from "./config/shared-aliases";

export default defineConfig({
  resolve: { alias: [...sharedAliases, { find: "@", replacement: fileURLToPath(new URL("./src", import.meta.url)) }] },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "packages/shared/src/**/*.test.ts"],
    passWithNoTests: true,
    setupFiles: ["src/test/setup.ts"],
  },
});
