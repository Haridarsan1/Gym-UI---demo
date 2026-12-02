import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { sharedAliases } from "../config/shared-aliases";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      ...sharedAliases,
      { find: /^@\/api\/repo$/, replacement: at("../packages/shared/src/repo/index.ts") },
      { find: /^@server\//, replacement: `${at("./src")}/` },
      { find: "@", replacement: at("../src") },
    ],
  },
  test: { environment: "node", globalSetup: ["./src/test/globalSetup.ts"], include: ["src/**/*.test.ts"], testTimeout: 20_000, hookTimeout: 60_000, fileParallelism: false },
});
