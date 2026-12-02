import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { fixtures } from "@/api/repo/contract";
import type { Member, Membership } from "@/domain/types";
import { connect } from "@server/db/postgres/client";
import { postgresRepos } from "@server/db/postgres";
import * as r from "@server/db/postgres/rows";
import * as s from "@server/db/schema";
import { TEST_ADMIN_URL, TEST_APP_URL } from "@server/test/dbUrls";

/** A record goes into a table and comes back from a repository exactly as it was: no field lost, none invented, nulls only where the domain has them. */
const owner = connect(TEST_ADMIN_URL, 2);
const app = connect(TEST_APP_URL, 4);
const repos = postgresRepos(app);
const f = fixtures();

beforeAll(async () => {
  await owner.db.execute(sql.raw("truncate audit_events, credit_ledger, bookings, check_ins, email_log, workout_logs, workout_plan_versions, trainer_reviews, trainer_assignments, payments, invoices, memberships, consents, members, staff_roles, gym_policies, exercises, users, branches, gyms cascade"));
  await owner.db.insert(s.gyms).values(f.tenants.map(r.gymToRow));
  await owner.db.insert(s.branches).values(f.branches.map(r.branchToRow));
});
afterAll(async () => {
  await owner.close();
  await app.close();
});

describe("records survive a round trip through Postgres", () => {
  it("a member with every optional field, including the invitation the lookup finds by hash", async () => {
    const m: Member = {
      id: "mem_full", tenantId: "gym_a", userId: "u_mem_full", name: "Full Record", phone: "9820011122", email: "full@example.in", dateOfBirth: "1990-05-17", gender: "female", homeBranchId: "br_a",
      joinedOn: "2026-01-01", qrToken: "qr-full-token-abc", emergencyContact: { name: "Kin", phone: "9820099999" }, leadSource: "walk-in", sharesContactWith: ["mem_other"], importBatchId: "imp_1",
      appInvite: { token: "inv_full_secret", sentAt: "2026-11-17T06:30:00.000Z", joinedAt: "2026-11-18T06:30:00.000Z", to: "full@example.in" }, archivedAt: "2026-12-01T00:00:00.000Z",
    };
    await owner.db.insert(s.members).values(r.memberToRow(m));
    expect(await repos.forGym("gym_a").members.get("mem_full")).toEqual(m);
    expect(await repos.global.members.findByInviteToken("inv_full_secret")).toEqual(m);
  });

  it("a membership with terms, freezes, a null visit count and every optional field", async () => {
    await owner.db.insert(s.members).values(r.memberToRow({ id: "mem_ms", tenantId: "gym_a", name: "M", phone: "9820000000", homeBranchId: "br_a", joinedOn: "2026-01-01", qrToken: "qr-ms-token-abc" }));
    const ms: Membership = {
      id: "ms_full", tenantId: "gym_a", memberId: "mem_ms", planId: "pl", terms: { name: "Quarterly", kind: "time", pricePaise: 600000, taxRateBp: 1800, durationDays: 90, branchIds: ["br_a"], graceDays: 3 },
      status: "frozen", startsOn: "2026-11-01", endsOn: "2027-01-30", visitsRemaining: null, freezes: [{ from: "2026-11-10", to: "2026-11-17", reason: "Travel" }], graceUntil: "2027-02-02", graceDays: 3,
      canceledEffectiveOn: "2027-01-30", cancelReason: "Moved", autoRenew: true, autoRenewMethod: "upi", renewsMembershipId: "ms_prev", upgradeOf: "ms_old", invoiceId: "inv_x", createdAt: "2026-11-01T05:00:00.000Z",
    };
    await owner.db.insert(s.memberships).values(r.membershipToRow(ms));
    expect(await repos.forGym("gym_a").memberships.listForMember("mem_ms")).toEqual([ms]);
  });

  it("every fixture record comes back equal", async () => {
    await owner.db.insert(s.users).values(f.users.map(r.userToRow));
    await owner.db.insert(s.staffRoles).values(f.staffRoles.map(r.staffToRow));
    await owner.db.insert(s.gymPolicies).values(f.gymPolicies.map(r.policiesToRow));
    await owner.db.insert(s.members).values(f.members.map(r.memberToRow));
    await owner.db.insert(s.consents).values(f.consents.map(r.consentToRow));
    await owner.db.insert(s.invoices).values(f.invoices.map(r.invoiceToRow));
    await owner.db.insert(s.payments).values(f.payments.map(r.paymentToRow));
    await owner.db.insert(s.checkIns).values(f.checkIns.map(r.checkInToRow));
    await owner.db.insert(s.emailLog).values(f.emailLog.map(r.emailToRow));
    await owner.db.insert(s.exercises).values(f.exercises.map(r.exerciseToRow));
    const a = repos.forGym("gym_a");
    const inA = <T extends { tenantId: string | null }>(rows: T[]) => rows.filter((x) => x.tenantId === "gym_a");
    const byId = <T extends { id: string }>(rows: T[]) => [...rows].sort((x, y) => x.id.localeCompare(y.id));
    expect(await a.gym.get()).toEqual(f.tenants[0]);
    expect(await a.policies.get()).toEqual(f.gymPolicies[0]);
    expect(byId(await a.users.listByGym())).toEqual(byId(inA(f.users)));
    expect(await a.staff.listByGym()).toEqual(inA(f.staffRoles));
    expect(byId(await a.branches.list())).toEqual(byId(inA(f.branches)));
    expect(await a.consents.listForMembers(["mem_a1"])).toEqual(inA(f.consents));
    expect(await a.invoices.listForMember("mem_a1")).toEqual(inA(f.invoices));
    expect(await a.payments.listForMember("mem_a1")).toEqual(inA(f.payments));
    expect(byId(await a.checkIns.listForMember("mem_a1"))).toEqual(byId(inA(f.checkIns)));
    expect(await a.emailLog.get("em_a1")).toEqual(f.emailLog[0]);
    expect(await a.exercises.getMany(["ex_a", "ex_shared"])).toEqual([f.exercises[0], f.exercises[1]]);
  });
});
