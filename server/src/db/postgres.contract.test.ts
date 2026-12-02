import { afterAll } from "vitest";
import { sql } from "drizzle-orm";
import { describeRepoContract } from "@/api/repo/contract";
import { connect } from "@server/db/postgres/client";
import { postgresRepos } from "@server/db/postgres";
import * as r from "@server/db/postgres/rows";
import * as s from "@server/db/schema";
import { TEST_ADMIN_URL, TEST_APP_URL } from "@server/test/dbUrls";

/**
 * The same contract the browser's Dexie implementation passes (`src/api/repo/contract.ts`), run unchanged against Postgres. The repositories under test
 * connect as `ember_app`, so row-level security is in force; seeding and emptying use the owner role, which can see across gyms.
 */
const owner = connect(TEST_ADMIN_URL, 2);
const app = connect(TEST_APP_URL, 10);
afterAll(async () => {
  await owner.close();
  await app.close();
});

const TABLES = [
  "audit_events", "credit_ledger", "bookings", "check_ins", "email_log", "workout_logs", "workout_plan_versions", "trainer_reviews", "trainer_assignments", "payments", "invoices", "memberships",
  "consents", "members", "staff_roles", "gym_policies", "exercises", "users", "branches", "gyms",
];

const insert = async <T>(table: Parameters<typeof owner.db.insert>[0], rows: T[]) => {
  if (rows.length) await owner.db.insert(table).values(rows as never);
};

describeRepoContract("Postgres", () => ({
  repos: postgresRepos(app),
  reset: async () => {
    await owner.db.execute(sql.raw(`truncate ${TABLES.join(", ")} cascade`));
  },
  seed: async (f) => {
    await insert(s.gyms, f.tenants.map(r.gymToRow));
    await insert(s.users, f.users.map(r.userToRow));
    await insert(s.branches, f.branches.map(r.branchToRow));
    await insert(s.staffRoles, f.staffRoles.map(r.staffToRow));
    await insert(s.gymPolicies, f.gymPolicies.map(r.policiesToRow));
    await insert(s.members, f.members.map(r.memberToRow));
    await insert(s.consents, f.consents.map(r.consentToRow));
    await insert(s.memberships, f.memberships.map(r.membershipToRow));
    await insert(s.invoices, f.invoices.map(r.invoiceToRow));
    await insert(s.payments, f.payments.map(r.paymentToRow));
    await insert(s.checkIns, f.checkIns.map(r.checkInToRow));
    await insert(s.emailLog, f.emailLog.map(r.emailToRow));
    await insert(s.trainerAssignments, f.trainerAssignments.map(r.assignmentToRow));
    await insert(s.workoutPlanVersions, f.workoutPlanVersions.map(r.planVersionToRow));
    await insert(s.workoutLogs, f.workoutLogs.map(r.workoutLogToRow));
    await insert(s.creditLedger, f.creditLedger.map(r.creditToRow));
    await insert(s.bookings, f.bookings.map(r.bookingToRow));
    await insert(s.trainerReviews, f.trainerReviews.map(r.reviewToRow));
    await insert(s.exercises, f.exercises.map(r.exerciseToRow));
  },
  auditCount: async (tenantId) => {
    const res = await owner.db.execute(sql`select count(*)::int as n from audit_events where gym_id = ${tenantId}`);
    return (res.rows[0] as { n: number }).n;
  },
}));
