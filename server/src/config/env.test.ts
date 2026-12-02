import { describe, expect, it } from "vitest";
import { loadConfig } from "@server/config/env";

const ok = { DATABASE_URL: "postgres://a:b@h:1/d", ADMIN_DATABASE_URL: "postgresql://o:p@h:1/d" };

describe("loadConfig", () => {
  it("reads both database URLs and defaults the port", () => {
    expect(loadConfig(ok)).toEqual({ port: 8787, databaseUrl: ok.DATABASE_URL, adminDatabaseUrl: ok.ADMIN_DATABASE_URL });
  });

  it("names the missing variable", () => {
    expect(() => loadConfig({ ADMIN_DATABASE_URL: ok.ADMIN_DATABASE_URL })).toThrow(/DATABASE_URL is not set/);
    expect(() => loadConfig({ DATABASE_URL: ok.DATABASE_URL })).toThrow(/ADMIN_DATABASE_URL is not set/);
  });

  it("refuses a URL that is not postgres and a port that is not a port", () => {
    expect(() => loadConfig({ ...ok, DATABASE_URL: "mysql://x" })).toThrow(/postgres:\/\//);
    expect(() => loadConfig({ ...ok, PORT: "99999" })).toThrow(/PORT/);
  });
});
