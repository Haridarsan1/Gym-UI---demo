import { and, count, desc, eq, gte, isNull, lt } from "drizzle-orm";
import { TenantMismatchError, type AuditRepo, type BranchRepo, type CheckInRepo, type EmailLogRepo, type GymRepo, type NotificationRepo, type PolicyRepo } from "@/api/repo/ports";
import * as s from "@server/db/schema";
import type { Run } from "@server/db/postgres/client";
import { assertOwn } from "@server/db/postgres/scope";
import { auditFromRow, auditToRow, branchFromRow, checkInFromRow, checkInToRow, emailFromRow, emailToRow, gymFromRow, gymToRow, notificationFromRow, notificationToRow, policiesFromRow } from "@server/db/postgres/rows";

export const gym = (t: string, run: Run): GymRepo => ({
  get: async () => {
    const [r] = await run((tx) => tx.select().from(s.gyms).where(eq(s.gyms.id, t)));
    return r ? gymFromRow(r) : undefined;
  },
  save: async (tenant) => {
    if (tenant.id !== t) throw new TenantMismatchError("Gym");
    const { id: _id, ...next } = gymToRow(tenant);
    await run((tx) => tx.update(s.gyms).set(next).where(eq(s.gyms.id, t)));
  },
});

export const policies = (t: string, run: Run): PolicyRepo => ({
  get: async () => {
    const [r] = await run((tx) => tx.select().from(s.gymPolicies).where(eq(s.gymPolicies.gymId, t)).limit(1));
    return r ? policiesFromRow(r) : undefined;
  },
});

export const branches = (t: string, run: Run): BranchRepo => ({
  get: async (id) => {
    const [r] = await run((tx) => tx.select().from(s.branches).where(and(eq(s.branches.gymId, t), eq(s.branches.id, id))));
    return r ? branchFromRow(r) : undefined;
  },
  list: async () => (await run((tx) => tx.select().from(s.branches).where(eq(s.branches.gymId, t)))).map(branchFromRow),
});

export const checkIns = (t: string, run: Run): CheckInRepo => ({
  get: async (id) => {
    const [r] = await run((tx) => tx.select().from(s.checkIns).where(and(eq(s.checkIns.gymId, t), eq(s.checkIns.id, id))));
    return r ? checkInFromRow(r) : undefined;
  },
  add: async (row) => {
    assertOwn(t, row, "Check-in");
    await run((tx) => tx.insert(s.checkIns).values(checkInToRow(row)));
  },
  listForMember: async (memberId) => (await run((tx) => tx.select().from(s.checkIns).where(and(eq(s.checkIns.gymId, t), eq(s.checkIns.memberId, memberId))))).map(checkInFromRow),
  // `timestamptz` compares instants, so offsets in the stored values do not matter.
  listForBranchBetween: async (branchId, fromIso, toIso) =>
    (await run((tx) => tx.select().from(s.checkIns).where(and(eq(s.checkIns.gymId, t), eq(s.checkIns.branchId, branchId), gte(s.checkIns.at, new Date(fromIso)), lt(s.checkIns.at, new Date(toIso)))))).map(checkInFromRow),
  countOverridesBy: async (userId, fromIso, toIso) => {
    const [r] = await run((tx) =>
      tx.select({ n: count() }).from(s.checkIns).where(and(eq(s.checkIns.gymId, t), eq(s.checkIns.result, "override"), eq(s.checkIns.recordedBy, userId), gte(s.checkIns.at, new Date(fromIso)), lt(s.checkIns.at, new Date(toIso)))),
    );
    return r?.n ?? 0;
  },
});

export const emailLog = (t: string, run: Run): EmailLogRepo => ({
  add: async (row) => {
    assertOwn(t, row, "Email");
    await run((tx) => tx.insert(s.emailLog).values(emailToRow(row)));
  },
  put: async (row) => {
    assertOwn(t, row, "Email");
    const v = emailToRow(row);
    await run((tx) => tx.insert(s.emailLog).values(v).onConflictDoUpdate({ target: [s.emailLog.gymId, s.emailLog.id], set: v }));
  },
  get: async (id) => {
    const [r] = await run((tx) => tx.select().from(s.emailLog).where(and(eq(s.emailLog.gymId, t), eq(s.emailLog.id, id))));
    return r ? emailFromRow(r) : undefined;
  },
  listByGym: async () => (await run((tx) => tx.select().from(s.emailLog).where(eq(s.emailLog.gymId, t)))).map(emailFromRow),
  listByCampaign: async (campaign) => (await run((tx) => tx.select().from(s.emailLog).where(and(eq(s.emailLog.gymId, t), eq(s.emailLog.campaign, campaign))))).map(emailFromRow),
});

export const notifications = (t: string, run: Run): NotificationRepo => ({
  listForUser: async (userId, opts) => {
    const limit = opts?.limit ?? 50;
    const offset = opts?.offset ?? 0;
    return (
      await run((tx) =>
        tx
          .select()
          .from(s.notifications)
          .where(and(eq(s.notifications.gymId, t), eq(s.notifications.recipientUserId, userId)))
          .orderBy(desc(s.notifications.createdAt), desc(s.notifications.id))
          .limit(limit)
          .offset(offset),
      )
    ).map(notificationFromRow);
  },
  unreadCount: async (userId) => {
    const [r] = await run((tx) =>
      tx
        .select({ n: count() })
        .from(s.notifications)
        .where(and(eq(s.notifications.gymId, t), eq(s.notifications.recipientUserId, userId), isNull(s.notifications.readAt))),
    );
    return r?.n ?? 0;
  },
  markRead: async (recipientUserId, id) => {
    await run((tx) =>
      tx
        .update(s.notifications)
        .set({ readAt: new Date() })
        .where(and(eq(s.notifications.gymId, t), eq(s.notifications.recipientUserId, recipientUserId), eq(s.notifications.id, id), isNull(s.notifications.readAt))),
    );
  },
  markAllRead: async (userId) => {
    await run((tx) =>
      tx
        .update(s.notifications)
        .set({ readAt: new Date() })
        .where(and(eq(s.notifications.gymId, t), eq(s.notifications.recipientUserId, userId), isNull(s.notifications.readAt))),
    );
  },
  add: async (row) => {
    assertOwn(t, row, "Notification");
    return run(async (tx) => {
      const [inserted] = await tx
        .insert(s.notifications)
        .values(notificationToRow(row))
        .onConflictDoNothing({ target: [s.notifications.gymId, s.notifications.sourceKey] })
        .returning();
      if (inserted) return notificationFromRow(inserted);
      const [existing] = await tx
        .select()
        .from(s.notifications)
        .where(and(eq(s.notifications.gymId, t), eq(s.notifications.sourceKey, row.sourceKey)));
      return notificationFromRow(existing);
    });
  },
});

export const audit = (t: string, run: Run): AuditRepo => ({
  get: async (id) => {
    const [r] = await run((tx) => tx.select().from(s.auditEvents).where(and(eq(s.auditEvents.gymId, t), eq(s.auditEvents.id, id))));
    return r ? auditFromRow(r) : undefined;
  },
  append: async (event) => {
    assertOwn(t, event, "Audit event");
    await run((tx) => tx.insert(s.auditEvents).values(auditToRow(event)));
  },
});
