import { db } from "@/demo/db";
import { dexieRepos } from "@/api/repo/dexie";
import { describeRepoContract } from "@/api/repo/contract";

describeRepoContract("Dexie", () => ({
  repos: dexieRepos,
  reset: async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  },
  seed: async (f) => {
    await db.tenants.bulkAdd(f.tenants);
    await db.users.bulkAdd(f.users);
    await db.staffRoles.bulkAdd(f.staffRoles);
    await db.members.bulkAdd(f.members);
    await db.consents.bulkAdd(f.consents);
    await db.branches.bulkAdd(f.branches);
    await db.memberships.bulkAdd(f.memberships);
    await db.invoices.bulkAdd(f.invoices);
    await db.payments.bulkAdd(f.payments);
    await db.checkIns.bulkAdd(f.checkIns);
    await db.emailLog.bulkAdd(f.emailLog);
    await db.gymPolicies.bulkAdd(f.gymPolicies);
    await db.trainerAssignments.bulkAdd(f.trainerAssignments);
    await db.workoutPlanVersions.bulkAdd(f.workoutPlanVersions);
    await db.workoutLogs.bulkAdd(f.workoutLogs);
    await db.creditLedger.bulkAdd(f.creditLedger);
    await db.bookings.bulkAdd(f.bookings);
    await db.trainerReviews.bulkAdd(f.trainerReviews);
    await db.exercises.bulkAdd(f.exercises);
  },
  auditCount: (tenantId) => db.auditEvents.where("tenantId").equals(tenantId).count(),
}));
