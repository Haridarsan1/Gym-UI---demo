import { db } from "@/demo/db";
import type { ConsentRepo, MemberRepo, MemberSettingsRepo, StaffRepo, UserRepo } from "@/api/repo/ports";
import { TenantMismatchError } from "@/api/repo/ports";
import { assertOwn, own, ownAll } from "@/api/repo/dexie/scope";

const digits = (s: string) => s.replace(/\D/g, "");

export const users = (t: string): UserRepo => ({
  get: async (id) => own(t, await db.users.get(id)),
  getMany: async (ids) => ownAll(t, await db.users.bulkGet(ids)),
  listByGym: () => db.users.where("tenantId").equals(t).toArray(),
  add: async (user) => {
    assertOwn(t, user, "User");
    await db.users.add(user);
  },
});

export const staff = (t: string): StaffRepo => ({
  byUser: async (userId) => (await db.staffRoles.where("userId").equals(userId).toArray()).find((s) => s.tenantId === t),
  listByGym: () => db.staffRoles.where("tenantId").equals(t).toArray(),
});

export const members = (t: string): MemberRepo => ({
  get: async (id) => own(t, await db.members.get(id)),
  getMany: async (ids) => ownAll(t, await db.members.bulkGet(ids)),
  findByQrToken: (token) => db.members.where("tenantId").equals(t).filter((m) => m.qrToken === token).first(),
  listActive: (branchIds) => db.members.where("tenantId").equals(t).filter((m) => !m.archivedAt && branchIds.includes(m.homeBranchId)).toArray(),
  search: async ({ branchIds, query, limit }) => {
    const q = query;
    const d = digits(q);
    const all = await db.members.where("tenantId").equals(t).filter((m) => !m.archivedAt && branchIds.includes(m.homeBranchId)).toArray();
    return all
      .filter((m) => m.name.toLowerCase().includes(q) || (d.length >= 3 && digits(m.phone).includes(d)) || m.qrToken.toLowerCase().includes(q) || m.id.toLowerCase() === q)
      .sort((a, b) => Number(b.name.toLowerCase().startsWith(q)) - Number(a.name.toLowerCase().startsWith(q)) || a.name.localeCompare(b.name))
      .slice(0, limit);
  },
  update: async (id, patch) => {
    if (!own(t, await db.members.get(id))) throw new TenantMismatchError("Member");
    await db.members.update(id, patch);
  },
});

export const consents = (t: string): ConsentRepo => ({
  listForMembers: async (memberIds) => {
    const ids = new Set(memberIds);
    return db.consents.where("tenantId").equals(t).filter((c) => ids.has(c.memberId)).toArray();
  },
});

export const memberSettings = (t: string): MemberSettingsRepo => ({
  listByGym: () => db.memberSettings.where("tenantId").equals(t).toArray(),
});
