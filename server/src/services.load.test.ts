import { describe, expect, it } from "vitest";

/** The services are shared with the web app. On the server they must load with no Dexie, no browser and no demo code behind them. */
describe("shared services on the server", () => {
  it("load without Dexie or the demo", async () => {
    const [checkin, pass, desk, member, ctx, repo] = await Promise.all([
      import("@/api/checkin"),
      import("@/api/pass"),
      import("@/api/desk"),
      import("@/api/member"),
      import("@/api/context"),
      import("@/api/repo"),
    ]);
    for (const m of [checkin, pass, desk, member]) expect(Object.keys(m).length).toBeGreaterThan(0);
    expect(typeof ctx.open).toBe("function");
    expect(typeof repo.setDefaultRepos).toBe("function");
  });

  it("refuses a call when no repositories are bound, and a call with no session", async () => {
    const { open } = await import("@/api/context");
    await expect(open(null)).rejects.toMatchObject({ code: "unauthenticated" });
    await expect(open({ userId: "u", name: "x", role: "owner", tenantId: "g", branchIds: [] })).rejects.toThrow(/No repositories are configured/);
  });
});
