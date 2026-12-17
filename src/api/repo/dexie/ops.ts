import { db } from "@/demo/db";
import { TenantMismatchError, type AuditRepo, type BranchRepo, type CheckInRepo, type EmailLogRepo, type GymRepo, type NotificationRepo, type PolicyRepo } from "@/api/repo/ports";
import { assertOwn, inRange, own, ownAll } from "@/api/repo/dexie/scope";

export const gym = (t: string): GymRepo => ({
  get: () => db.tenants.get(t),
  save: async (tenant) => {
    if (tenant.id !== t) throw new TenantMismatchError("Gym");
    await db.tenants.put(tenant);
  },
});

export const policies = (t: string): PolicyRepo => ({
  get: () => db.gymPolicies.where("tenantId").equals(t).first(),
});

export const branches = (t: string): BranchRepo => ({
  get: async (id) => own(t, await db.branches.get(id)),
  list: () => db.branches.where("tenantId").equals(t).toArray(),
});

export const checkIns = (t: string): CheckInRepo => ({
  get: async (id) => own(t, await db.checkIns.get(id)),
  add: async (row) => {
    assertOwn(t, row, "Check-in");
    await db.checkIns.add(row);
  },
  listForMember: async (memberId) => ownAll(t, await db.checkIns.where("memberId").equals(memberId).toArray()),
  listForBranchBetween: (branchId, fromIso, toIso) => db.checkIns.where("tenantId").equals(t).filter((r) => r.branchId === branchId && inRange(r.at, fromIso, toIso)).toArray(),
  countOverridesBy: (userId, fromIso, toIso) => db.checkIns.where("tenantId").equals(t).filter((r) => r.result === "override" && r.recordedBy === userId && inRange(r.at, fromIso, toIso)).count(),
});

export const emailLog = (t: string): EmailLogRepo => ({
  add: async (row) => {
    assertOwn(t, row, "Email");
    await db.emailLog.add(row);
  },
  put: async (row) => {
    assertOwn(t, row, "Email");
    await db.emailLog.put(row);
  },
  get: async (id) => own(t, await db.emailLog.get(id)),
  listByGym: () => db.emailLog.where("tenantId").equals(t).toArray(),
  listByCampaign: (campaign) => db.emailLog.where("tenantId").equals(t).filter((e) => e.campaign === campaign).toArray(),
});

export const notifications = (t: string): NotificationRepo => ({
  listForUser: async (userId, opts) => {
    const all = await db.notifications.where("[tenantId+recipientUserId]").equals([t, userId]).toArray();
    all.sort((a, b) => (a.createdAt === b.createdAt ? (a.id < b.id ? 1 : -1) : a.createdAt < b.createdAt ? 1 : -1));
    const offset = opts?.offset ?? 0;
    const limit = opts?.limit ?? 50;
    return all.slice(offset, offset + limit);
  },
  unreadCount: (userId) => db.notifications.where("[tenantId+recipientUserId]").equals([t, userId]).filter((r) => r.readAt === null).count(),
  markRead: async (recipientUserId, id) => {
    const row = own(t, await db.notifications.get(id));
    if (!row || row.recipientUserId !== recipientUserId || row.readAt !== null) return;
    await db.notifications.update(id, { readAt: new Date().toISOString() });
  },
  markAllRead: async (userId) => {
    const now = new Date().toISOString();
    await db.notifications.where("[tenantId+recipientUserId]").equals([t, userId]).filter((r) => r.readAt === null).modify({ readAt: now });
  },
  add: async (row) => {
    assertOwn(t, row, "Notification");
    const existing = await db.notifications.where("[tenantId+sourceKey]").equals([t, row.sourceKey]).first();
    if (existing) return existing;
    await db.notifications.add(row);
    return row;
  },
});

export const audit = (t: string): AuditRepo => ({
  get: async (id) => own(t, await db.auditEvents.get(id)),
  append: async (event) => {
    assertOwn(t, event, "Audit event");
    await db.auditEvents.add(event);
  },
});
