import { sql } from "drizzle-orm";
import type { GymRepos, Repos } from "@/api/repo/ports";
import type { PgClient, Run } from "@server/db/postgres/client";
import { withGym } from "@server/db/postgres/client";
import { consents, members, memberSettings, staff, users } from "@server/db/postgres/people";
import { invoices, memberships, payments } from "@server/db/postgres/money";
import { audit, branches, checkIns, emailLog, gym, notifications, policies } from "@server/db/postgres/ops";
import { bookings, creditLedger, exercises, planVersions, reviews, trainerAssignments, workoutLogs } from "@server/db/postgres/training";
import { memberFromRow, userFromRow } from "@server/db/postgres/rows";
import * as s from "@server/db/schema";
import { and, eq } from "drizzle-orm";

function gymRepos(t: string, run: Run): GymRepos {
  return {
    tenantId: t,
    gym: gym(t, run), policies: policies(t, run), users: users(t, run), staff: staff(t, run), members: members(t, run), consents: consents(t, run), branches: branches(t, run),
    memberships: memberships(t, run), invoices: invoices(t, run), payments: payments(t, run), trainerAssignments: trainerAssignments(t, run), planVersions: planVersions(t, run),
    workoutLogs: workoutLogs(t, run), creditLedger: creditLedger(t, run), bookings: bookings(t, run), reviews: reviews(t, run), exercises: exercises(t, run),
    checkIns: checkIns(t, run), emailLog: emailLog(t, run), memberSettings: memberSettings(t, run), notifications: notifications(t, run), audit: audit(t, run),
  };
}

/** The same `Repos` the browser uses, on Postgres. Connect `client` as `ember_app`: row-level security is what makes every method “bound to one gym” in the database as well as in the code. */
export function postgresRepos(client: PgClient): Repos {
  const { db } = client;
  return {
    // Each call is its own short transaction with the gym set.
    forGym: (tenantId) => gymRepos(tenantId, (fn) => withGym(db, tenantId, fn)),
    // Every call in `fn` shares one transaction: they commit together or not at all.
    transaction: (tenantId, fn) => withGym(db, tenantId, (tx) => fn(gymRepos(tenantId, (inner) => inner(tx)))),
    global: {
      // The two doors in the wall: SECURITY DEFINER functions that take one value and return the least they can (drizzle/0001_rls.sql).
      users: {
        get: async (id) => {
          const res = await db.execute(sql`select * from ember_user_by_id(${id})`);
          const r = res.rows[0] as Record<string, unknown> | undefined;
          if (!r) return undefined;
          // A raw statement skips the column mappers, so the snake_case row is turned into the shape `userFromRow` takes (timestamptz may arrive as text).
          return userFromRow({
            id: r.id as string, gymId: r.gym_id as string | null, name: r.name as string, email: r.email as string | null, phone: r.phone as string | null, role: r.role as string, status: r.status as string,
            mfaEnabled: r.mfa_enabled as boolean, memberId: r.member_id as string | null, login: (typeof r.login === "string" ? JSON.parse(r.login) : r.login) as never, createdAt: new Date(r.created_at as string | Date),
          });
        },
      },
      members: {
        findByInviteToken: async (token) => {
          if (!token) return undefined;
          const res = await db.execute(sql`select gym_id, member_id from ember_member_by_invite_token(${token})`);
          const hit = res.rows[0] as { gym_id: string; member_id: string } | undefined;
          if (!hit) return undefined;
          // Read the member inside its own gym, so the row comes through the same wall as every other read.
          const [r] = await withGym(db, hit.gym_id, (tx) => tx.select().from(s.members).where(and(eq(s.members.gymId, hit.gym_id), eq(s.members.id, hit.member_id))));
          return r ? memberFromRow(r) : undefined;
        },
      },
    },
  };
}
