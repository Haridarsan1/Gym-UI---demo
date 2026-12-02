import { describe, expect, it } from "vitest";
import { buildApp } from "@server/app";

describe("the HTTP app", () => {
  it("answers /healthz without a database", async () => {
    const app = buildApp();
    const res = await app.inject({ method: "GET", url: "/healthz" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok" });
    await app.close();
  });

  it("returns 404 JSON for a route that does not exist", async () => {
    const app = buildApp();
    const res = await app.inject({ method: "GET", url: "/nope" });
    expect(res.statusCode).toBe(404);
    await app.close();
  });
});
