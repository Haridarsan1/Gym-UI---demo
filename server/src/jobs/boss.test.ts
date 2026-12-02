import { describe, expect, it } from "vitest";
import pg from "pg";
import { makeBoss } from "@server/jobs/boss";
import { TEST_ADMIN_URL } from "@server/test/dbUrls";

describe("pg-boss", () => {
  it("starts against the Docker database, creates its own schema, takes a job and stops", async () => {
    const boss = makeBoss(TEST_ADMIN_URL);
    boss.on("error", (e) => { throw e; });
    await boss.start();
    try {
      await boss.createQueue("smoke");
      const id = await boss.send("smoke", { hello: "ember" });
      expect(id).toBeTruthy();
    } finally {
      await boss.stop({ graceful: true, timeout: 5000 });
    }
    const c = new pg.Client({ connectionString: TEST_ADMIN_URL });
    await c.connect();
    const r = await c.query("select count(*)::int as n from information_schema.schemata where schema_name = 'pgboss'");
    await c.end();
    expect(r.rows[0].n).toBe(1);
  });
});
