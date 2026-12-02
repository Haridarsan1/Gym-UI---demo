import { db } from "@/demo/db";
import type { AuditRepo, BranchRepo, CheckInRepo, EmailLogRepo, GymRepo, PolicyRepo } from "@/api/repo/ports";
import { assertOwn, inRange, own, ownAll } from "@/api/repo/dexie/scope";

export const gym = (t: string): GymRepo => ({
  get: () => db.tenants.get(t),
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
  get: async (id) => own(t, await db.emailLog.get(id)),
  listByCampaign: (campaign) => db.emailLog.where("tenantId").equals(t).filter((e) => e.campaign === campaign).toArray(),
});

export const audit = (t: string): AuditRepo => ({
  append: async (event) => {
    assertOwn(t, event, "Audit event");
    await db.auditEvents.add(event);
  },
});
