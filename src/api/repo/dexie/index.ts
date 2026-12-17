import { db } from "@/demo/db";
import type { GymRepos, Repos } from "@/api/repo/ports";
import { consents, members, memberSettings, staff, users } from "@/api/repo/dexie/people";
import { invoices, memberships, payments } from "@/api/repo/dexie/money";
import { bookings, creditLedger, exercises, planVersions, reviews, trainerAssignments, workoutLogs } from "@/api/repo/dexie/training";
import { audit, branches, checkIns, emailLog, gym, notifications, policies } from "@/api/repo/dexie/ops";

/**
 * The browser’s implementation: IndexedDB through Dexie. Together with `src/demo/` this is the only code that may import the database.
 * `transaction` keeps the demo’s old guarantee (one writer at a time across every table), and Dexie lets code that has not been converted yet, and still
 * uses `db` directly, join the same transaction, so files can move to repositories one at a time.
 */
export function dexieGymRepos(tenantId: string): GymRepos {
  const t = tenantId;
  return { tenantId: t, gym: gym(t), policies: policies(t), users: users(t), staff: staff(t), members: members(t), consents: consents(t), branches: branches(t), memberships: memberships(t), invoices: invoices(t), payments: payments(t), trainerAssignments: trainerAssignments(t), planVersions: planVersions(t), workoutLogs: workoutLogs(t), creditLedger: creditLedger(t), bookings: bookings(t), reviews: reviews(t), exercises: exercises(t), checkIns: checkIns(t), emailLog: emailLog(t), memberSettings: memberSettings(t), notifications: notifications(t), audit: audit(t) };
}

export const dexieRepos: Repos = {
  forGym: dexieGymRepos,
  // The callback must itself be an `async` function: Dexie counts the first native `await` only for those, and a plain function that returns a promise commits early.
  transaction: (tenantId, fn) => db.transaction("rw", db.tables, async () => await fn(dexieGymRepos(tenantId))),
  global: {
    users: { get: (id) => db.users.get(id) },
    members: {
      // A scan of every gym, kept behind this one name. Postgres looks up a hash of the token on an index.
      findByInviteToken: async (token) => (await db.members.toArray()).find((m) => m.appInvite?.token === token),
    },
  },
};
