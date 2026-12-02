import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: { alias: { "@server": at("./src"), "@": at("../src") } },
  test: { environment: "node", globalSetup: ["./src/test/globalSetup.ts"], include: ["src/**/*.test.ts"], testTimeout: 20_000, hookTimeout: 60_000, fileParallelism: false },
});
