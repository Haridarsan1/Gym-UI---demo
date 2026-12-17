import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import pg from "pg";
import { runMigrations } from "@server/db/migrate";
import { TEST_ADMIN_URL, TEST_APP_URL, TEST_SUPER_URL } from "@server/test/dbUrls";

const A = "gym_a";
const B = "gym_b";
const NOW = "2026-11-17T06:30:00Z";

let owner: pg.Pool;
let app: pg.Pool;

/** Runs `fn` as `ember_app` inside a transaction that sets the gym the way the server does (or sets none), then rolls back so tests leave nothing behind. */
async function asApp<T>(gym: string | null, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await app.connect();
  try {
    await c.query("begin");
    if (gym !== null) await c.query("select set_config('app.gym_id', $1, true)", [gym]);
    return await fn(c);
  } finally {
    await c.query("rollback").catch(() => undefined);
    c.release();
  }
}

const refused = async (p: Promise<unknown>): Promise<string> => {
  try {
    await p;
  } catch (e) {
    return (e as Error).message;
  }
  return "";
};

async function seed(): Promise<void> {
  await owner.query("truncate gyms, users, exercises, audit_events cascade");
  for (const g of [A, B]) {
    await owner.query("insert into gyms (id, slug, name, currency, time_zone, subscription, created_at) values ($1, $1, $1, 'INR', 'Asia/Kolkata', '{\"state\":\"paid\",\"saasPlanId\":\"p\"}', $2)", [g, NOW]);
    await owner.query("insert into branches (gym_id, id, name, city, state_code, invoice_prefix, hours, rooms, active) values ($1, $2, 'b', 'Mumbai', '27', 'TEST1', '[]', '[]', true)", [g, `br_${g}`]);
    await owner.query("insert into members (gym_id, id, name, phone, home_branch_id, joined_on, qr_token, invite_token_hash) values ($1, $2, 'm', '9820000000', $3, '2026-01-01', $4, encode(sha256(convert_to($5, 'UTF8')), 'hex'))", [g, `mem_${g}`, `br_${g}`, `qr-${g}`, `inv_${g}`]);
    await owner.query("insert into users (id, gym_id, name, role, status, mfa_enabled, created_at) values ($1, $2, 'u', 'front_desk', 'active', false, $3)", [`u_${g}`, g, NOW]);
    await owner.query("insert into audit_events (id, gym_id, actor_id, actor_role, at, action, entity_type, entity_id) values ($1, $2, 'u', 'owner', $3, 'record.edit', 'x', 'y')", [`ae_${g}`, g, NOW]);
    await owner.query("insert into credit_ledger (gym_id, id, member_id, kind, credits, created_by, created_at, idempotency_key) values ($1, $2, $3, 'purchase', 5, 'u', $4, $5)", [g, `cl_${g}`, `mem_${g}`, NOW, `idem-${g}`]);
    await owner.query("insert into exercises (id, gym_id, name, category, muscle_groups, equipment, instructions, substitution_ids, archived) values ($1, $2, 'e', 'strength', '[]', '[]', '', '[]', false)", [`ex_${g}`, g]);
    await owner.query("insert into notifications (gym_id, id, recipient_user_id, kind, title, link, created_at, read_at, source_key) values ($1, $2, $3, 'booking_confirmed', 'Session booked', '/m/book', $4, null, $5)", [g, `ntf_${g}`, `u_${g}`, NOW, `k_${g}`]);
  }
  await owner.query("insert into exercises (id, gym_id, name, category, muscle_groups, equipment, instructions, substitution_ids, archived) values ('ex_shared', null, 'e', 'strength', '[]', '[]', '', '[]', false)");
  await owner.query("insert into users (id, gym_id, name, role, status, mfa_enabled, created_at) values ('u_admin', null, 'admin', 'platform_admin', 'active', false, $1)", [NOW]);
  await owner.query("insert into audit_events (id, gym_id, actor_id, actor_role, at, action, entity_type, entity_id) values ('ae_platform', null, 'u_admin', 'platform_admin', $1, 'saasplan.change', 'x', 'y')", [NOW]);
}

beforeAll(async () => {
  await runMigrations(TEST_ADMIN_URL);
  owner = new pg.Pool({ connectionString: TEST_ADMIN_URL, max: 2 });
  app = new pg.Pool({ connectionString: TEST_APP_URL, max: 2 });
});
beforeEach(seed);
afterAll(async () => {
  await owner.end();
  await app.end();
});

describe("migrations", () => {
  it("apply to an empty database, and again without changing anything", async () => {
    const name = `ember_mig_${Date.now()}`;
    const su = new pg.Client({ connectionString: TEST_SUPER_URL });
    await su.connect();
    try {
      await su.query(`create database ${name} owner ember_owner`);
      const url = TEST_ADMIN_URL.replace(/\/[^/]+$/, `/${name}`);
      await runMigrations(url);
      await runMigrations(url);
      const c = new pg.Client({ connectionString: url });
      await c.connect();
      const r = await c.query("select count(*)::int n from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'");
      await c.end();
      expect(r.rows[0].n).toBe(26);
    } finally {
      await su.query(`drop database if exists ${name} with (force)`);
      await su.end();
    }
  });
});

describe("the wall is built the way it is meant to be", () => {
  it("every table has row-level security enabled and forced, and ember_app owns none", async () => {
    const r = await owner.query("select relname, relrowsecurity, relforcerowsecurity, pg_get_userbyid(relowner) as owner from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'");
    expect(r.rows.length).toBe(26);
    for (const t of r.rows) {
      expect(t, t.relname).toMatchObject({ relrowsecurity: true, relforcerowsecurity: true, owner: "ember_owner" });
    }
  });

  it("ember_app is not a superuser, cannot bypass row-level security, and cannot create roles or databases", async () => {
    const r = await owner.query("select rolname, rolsuper, rolbypassrls, rolcreaterole, rolcreatedb from pg_roles where rolname in ('ember_app', 'ember_owner') order by 1");
    expect(r.rows).toEqual([
      { rolname: "ember_app", rolsuper: false, rolbypassrls: false, rolcreaterole: false, rolcreatedb: false },
      { rolname: "ember_owner", rolsuper: false, rolbypassrls: true, rolcreaterole: false, rolcreatedb: false },
    ]);
  });
});

describe("one gym at a time", () => {
  it("with no gym set, every table shows zero rows (Ember’s shared exercises, which belong to no gym, are the one thing readable)", async () => {
    const tables = (await owner.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'")).rows.map((x) => x.relname as string);
    await asApp(null, async (c) => {
      for (const t of tables) expect((await c.query(`select count(*)::int n from ${t}`)).rows[0].n, t).toBe(t === "exercises" ? 1 : 0);
    });
  });

  it("with gym A set, sees A’s rows and nothing of B’s", async () => {
    await asApp(A, async (c) => {
      expect((await c.query("select id from members")).rows).toEqual([{ id: `mem_${A}` }]);
      expect((await c.query("select id from gyms")).rows).toEqual([{ id: A }]);
      expect((await c.query("select id from users order by id")).rows).toEqual([{ id: `u_${A}` }]);
      expect((await c.query("select id from audit_events")).rows).toEqual([{ id: `ae_${A}` }]);
      expect((await c.query("select id from credit_ledger")).rows).toEqual([{ id: `cl_${A}` }]);
      expect((await c.query("select id from notifications")).rows).toEqual([{ id: `ntf_${A}` }]);
      expect((await c.query("select id from members where id = $1", [`mem_${B}`])).rows).toEqual([]);
    });
  });

  it("Ember’s exercise library is visible to every gym, next to the gym’s own, and never another gym’s", async () => {
    await asApp(A, async (c) => {
      expect((await c.query("select id from exercises order by id")).rows.map((x) => x.id)).toEqual(["ex_gym_a", "ex_shared"]);
    });
  });

  it("an insert that carries another gym’s id is refused, and so is one with no gym set", async () => {
    const insert = (gym: string) => `insert into branches (gym_id, id, name, city, state_code, invoice_prefix, hours, rooms, active) values ('${gym}', 'br_new', 'b', 'c', '27', 'TEST1', '[]', '[]', true)`;
    await asApp(A, async (c) => expect(await refused(c.query(insert(B)))).toMatch(/row-level security/));
    await asApp(null, async (c) => expect(await refused(c.query(insert(A)))).toMatch(/row-level security/));
    await asApp(A, async (c) => {
      await c.query(insert(A));
      expect((await c.query("select count(*)::int n from branches")).rows[0].n).toBe(2);
    });
  });

  it("an update cannot reach another gym’s row, and cannot move a row into another gym", async () => {
    await asApp(A, async (c) => {
      expect((await c.query("update members set name = 'hacked' where id = $1", [`mem_${B}`])).rowCount).toBe(0);
      expect(await refused(c.query("update members set gym_id = $1 where id = $2", [B, `mem_${A}`]))).toMatch(/row-level security/);
    });
    expect((await owner.query("select name from members where id = $1", [`mem_${B}`])).rows[0].name).toBe("m");
  });

  it("gym A cannot read or update gym B’s notifications", async () => {
    await asApp(A, async (c) => {
      expect((await c.query("select id from notifications where id = $1", [`ntf_${B}`])).rows).toEqual([]);
      expect((await c.query("update notifications set read_at = $1 where id = $2", [NOW, `ntf_${B}`])).rowCount).toBe(0);
    });
    expect((await owner.query("select read_at from notifications where id = $1", [`ntf_${B}`])).rows[0].read_at).toBeNull();
  });

  it("a gym cannot add or change Ember’s shared exercises", async () => {
    await asApp(A, async (c) => {
      expect(await refused(c.query("insert into exercises (id, gym_id, name, category, muscle_groups, equipment, instructions, substitution_ids, archived) values ('ex_x', null, 'e', 'strength', '[]', '[]', '', '[]', false)"))).toMatch(/row-level security/);
    });
    await asApp(A, async (c) => {
      expect((await c.query("update exercises set name = 'hacked' where id = 'ex_shared'")).rowCount).toBe(0);
    });
  });

  it("the setting lasts one transaction: the next transaction on the same connection sees nothing", async () => {
    const c = await app.connect();
    try {
      await c.query("begin");
      await c.query("select set_config('app.gym_id', $1, true)", [A]);
      expect((await c.query("select count(*)::int n from members")).rows[0].n).toBe(1);
      await c.query("commit");
      await c.query("begin");
      expect((await c.query("select count(*)::int n from members")).rows[0].n).toBe(0);
      await c.query("rollback");
    } finally {
      c.release();
    }
  });
});

describe("append only", () => {
  it("the audit log and the credit ledger take new rows and refuse UPDATE and DELETE", async () => {
    await asApp(A, async (c) => {
      await c.query("insert into audit_events (id, gym_id, actor_id, actor_role, at, action, entity_type, entity_id) values ('ae_new', $1, 'u', 'owner', now(), 'record.edit', 'x', 'y')", [A]);
    });
    await asApp(A, async (c) => expect(await refused(c.query("update audit_events set reason = 'edited'"))).toMatch(/permission denied/));
    await asApp(A, async (c) => expect(await refused(c.query("delete from audit_events"))).toMatch(/permission denied/));
    await asApp(A, async (c) => expect(await refused(c.query("update credit_ledger set credits = 99"))).toMatch(/permission denied/));
    await asApp(A, async (c) => expect(await refused(c.query("delete from credit_ledger"))).toMatch(/permission denied/));
    await asApp(A, async (c) => expect(await refused(c.query("truncate audit_events"))).toMatch(/permission denied/));
  });

  it("an audit event cannot be written into another gym", async () => {
    await asApp(A, async (c) => {
      expect(await refused(c.query("insert into audit_events (id, gym_id, actor_id, actor_role, at, action, entity_type, entity_id) values ('ae_x', $1, 'u', 'owner', now(), 'record.edit', 'x', 'y')", [B]))).toMatch(/row-level security/);
    });
  });
});

describe("the app role cannot take the wall down", () => {
  it("cannot disable row-level security, drop a policy, change role or turn row_security off", async () => {
    await asApp(A, async (c) => expect(await refused(c.query("alter table members disable row level security"))).toMatch(/must be owner/));
    await asApp(A, async (c) => expect(await refused(c.query("drop policy gym_isolation on members"))).toMatch(/must be owner/));
    await asApp(A, async (c) => expect(await refused(c.query("set role ember_owner"))).toMatch(/permission denied/));
    await asApp(A, async (c) => {
      await c.query("set local row_security = off");
      expect(await refused(c.query("select * from members"))).toMatch(/row-level security/);
    });
    await asApp(A, async (c) => expect(await refused(c.query("create table sneaky (x int)"))).toMatch(/permission denied/));
  });

  it("cannot read the tables’ other schemas or the migration history", async () => {
    await asApp(A, async (c) => expect(await refused(c.query("select * from drizzle.__drizzle_migrations"))).toMatch(/permission denied/));
  });
});

describe("the two doors", () => {
  it("find a login before its gym is known, including a platform administrator who has no gym", async () => {
    await asApp(A, async (c) => {
      expect((await c.query("select id, gym_id, role from ember_user_by_id('u_admin')")).rows).toEqual([{ id: "u_admin", gym_id: null, role: "platform_admin" }]);
      expect((await c.query("select id, gym_id from ember_user_by_id($1)", [`u_${B}`])).rows).toEqual([{ id: `u_${B}`, gym_id: B }]);
      expect((await c.query("select * from ember_user_by_id('nobody')")).rows).toEqual([]);
    });
    await asApp(null, async (c) => expect((await c.query("select id from ember_user_by_id('u_admin')")).rows).toHaveLength(1));
  });

  it("find an invitation by its token in whichever gym sent it, returning only the gym and the member", async () => {
    await asApp(null, async (c) => {
      expect((await c.query("select * from ember_member_by_invite_token($1)", [`inv_${B}`])).rows).toEqual([{ gym_id: B, member_id: `mem_${B}` }]);
      expect((await c.query("select * from ember_member_by_invite_token('inv_unknown')")).rows).toEqual([]);
      expect((await c.query("select * from ember_member_by_invite_token('')")).rows).toEqual([]);
    });
  });

  it("do not widen what the tables show: the same connection still sees only its own gym", async () => {
    await asApp(A, async (c) => {
      await c.query("select * from ember_user_by_id('u_admin')");
      expect((await c.query("select id from users")).rows).toEqual([{ id: `u_${A}` }]);
      expect((await c.query("select id from members")).rows).toEqual([{ id: `mem_${A}` }]);
    });
  });

  it("cannot be called by the public, only by ember_app", async () => {
    const r = await owner.query("select p.proname, has_function_privilege('public', p.oid, 'execute') as pub, has_function_privilege('ember_app', p.oid, 'execute') as app from pg_proc p where proname in ('ember_user_by_id', 'ember_member_by_invite_token') order by 1");
    expect(r.rows).toEqual([
      { proname: "ember_member_by_invite_token", pub: false, app: true },
      { proname: "ember_user_by_id", pub: false, app: true },
    ]);
  });
});
