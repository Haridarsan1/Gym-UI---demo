import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sharedAliases } from "../../config/shared-aliases";

/** The shared code is reached by the same names from the web app, Vitest and the server. The three maps (Vite/Vitest, root tsconfig, server tsconfig) must agree. */
const paths = (file: string): Record<string, string[]> => JSON.parse(readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")).compilerOptions.paths;

const SHARED_KEYS = [
  "@/domain/*",
  "@/lib/when",
  "@/api/repo/ports",
  "@/api/repo/contract",
  "@/api/repo/registry",
  ...["runtime", "context", "errors", "clock", "policies", "desk", "checkin", "pass", "member"].map((n) => `@/api/${n}`),
];

describe("shared code aliases", () => {
  it("every alias target exists and the three maps name the same files", () => {
    const root = paths("tsconfig.json");
    const server = paths("server/tsconfig.json");
    expect(Object.keys(root).slice(0, SHARED_KEYS.length)).toEqual(SHARED_KEYS);
    expect(Object.keys(server).slice(0, SHARED_KEYS.length)).toEqual(SHARED_KEYS);
    // Only the server binds the repositories without Dexie: the web app’s own `@/api/repo` binds Dexie and the demo runtime.
    expect(server["@/api/repo"]).toEqual(["../packages/shared/src/repo/index.ts"]);
    for (const k of SHARED_KEYS) {
      expect(server[k]![0]).toBe(`../${root[k]![0]}`);
      expect(existsSync(root[k]![0]!.replace("/*", "")), k).toBe(true);
    }
    expect(sharedAliases).toHaveLength(SHARED_KEYS.length);
    // The catch-all comes last, or it would swallow the shared names.
    expect(Object.keys(root).at(-1)).toBe("@/*");
  });

  it("nothing is left of the shared code in the web app's own folders", () => {
    expect(existsSync("src/domain")).toBe(false);
    expect(existsSync("src/api/repo/ports.ts")).toBe(false);
    expect(existsSync("src/api/repo/contract.ts")).toBe(false);
    expect(existsSync("src/lib/when.ts")).toBe(false);
    for (const n of ["context", "errors", "clock", "policies", "desk", "checkin", "pass", "member"]) expect(existsSync(`src/api/${n}.ts`), n).toBe(false);
  });
});
