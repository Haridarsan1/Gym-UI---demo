import { and, eq, inArray, sql } from "drizzle-orm";
import type { ConsentRepo, MemberRepo, MemberSettingsRepo, StaffRepo, UserRepo } from "@/api/repo/ports";
import { TenantMismatchError } from "@/api/repo/ports";
import * as s from "@server/db/schema";
import type { Run } from "@server/db/postgres/client";
import { applyPatch, assertOwn, likeEscape } from "@server/db/postgres/scope";
import { consentFromRow, memberFromRow, memberSettingsFromRow, memberToRow, staffFromRow, userFromRow, userToRow } from "@server/db/postgres/rows";

const digits = (v: string) => v.replace(/\D/g, "");

export const users = (t: string, run: Run): UserRepo => ({
  get: async (id) => {
    const [r] = await run((tx) => tx.select().from(s.users).where(eq(s.users.id, id)));
    return r && r.gymId === t ? userFromRow(r) : undefined;
  },
  getMany: async (ids) => (ids.length ? (await run((tx) => tx.select().from(s.users).where(inArray(s.users.id, ids)))).map(userFromRow) : []),
  listByGym: async () => (await run((tx) => tx.select().from(s.users).where(eq(s.users.gymId, t)))).map(userFromRow),
  add: async (user) => {
    assertOwn(t, user, "User");
    await run((tx) => tx.insert(s.users).values(userToRow(user)));
  },
});

export const staff = (t: string, run: Run): StaffRepo => ({
  byUser: async (userId) => {
    const [r] = await run((tx) => tx.select().from(s.staffRoles).where(and(eq(s.staffRoles.gymId, t), eq(s.staffRoles.userId, userId))).limit(1));
    return r ? staffFromRow(r) : undefined;
  },
  listByGym: async () => (await run((tx) => tx.select().from(s.staffRoles).where(eq(s.staffRoles.gymId, t)))).map(staffFromRow),
});

export const members = (t: string, run: Run): MemberRepo => ({
  get: async (id) => {
    const [r] = await run((tx) => tx.select().from(s.members).where(and(eq(s.members.gymId, t), eq(s.members.id, id))));
    return r ? memberFromRow(r) : undefined;
  },
  getMany: async (ids) => (ids.length ? (await run((tx) => tx.select().from(s.members).where(and(eq(s.members.gymId, t), inArray(s.members.id, ids))))).map(memberFromRow) : []),
  findByQrToken: async (token) => {
    const [r] = await run((tx) => tx.select().from(s.members).where(and(eq(s.members.gymId, t), eq(s.members.qrToken, token))).limit(1));
    return r ? memberFromRow(r) : undefined;
  },
  listActive: async (branchIds) => {
    if (!branchIds.length) return [];
    return (await run((tx) => tx.select().from(s.members).where(and(eq(s.members.gymId, t), sql`${s.members.archivedAt} is null`, inArray(s.members.homeBranchId, branchIds))))).map(memberFromRow);
  },
  search: async ({ branchIds, query, limit }) => {
    if (!branchIds.length) return [];
    const q = query;
    const d = digits(q);
    const like = `%${likeEscape(q)}%`;
    const starts = `${likeEscape(q)}%`;
    const rows = await run((tx) =>
      tx
        .select()
        .from(s.members)
        .where(and(
          eq(s.members.gymId, t),
          sql`${s.members.archivedAt} is null`,
          inArray(s.members.homeBranchId, branchIds),
          sql`(lower(${s.members.name}) like ${like} or (${d.length >= 3} and regexp_replace(${s.members.phone}, '\\D', '', 'g') like ${`%${d}%`}) or lower(${s.members.qrToken}) like ${like} or lower(${s.members.id}) = ${q})`,
        ))
        .orderBy(sql`(lower(${s.members.name}) like ${starts}) desc`, sql`lower(${s.members.name})`, s.members.name)
        .limit(limit),
    );
    return rows.map(memberFromRow);
  },
  update: async (id, patch) => {
    await run(async (tx) => {
      const [r] = await tx.select().from(s.members).where(and(eq(s.members.gymId, t), eq(s.members.id, id))).for("update");
      if (!r) throw new TenantMismatchError("Member");
      const { id: _id, gymId: _gym, ...next } = memberToRow(applyPatch(memberFromRow(r), patch));
      await tx.update(s.members).set(next).where(and(eq(s.members.gymId, t), eq(s.members.id, id)));
    });
  },
});

export const consents = (t: string, run: Run): ConsentRepo => ({
  listForMembers: async (memberIds) => (memberIds.length ? (await run((tx) => tx.select().from(s.consents).where(and(eq(s.consents.gymId, t), inArray(s.consents.memberId, memberIds))))).map(consentFromRow) : []),
});

export const memberSettings = (t: string, run: Run): MemberSettingsRepo => ({
  listByGym: async () => (await run((tx) => tx.select().from(s.memberSettings).where(eq(s.memberSettings.gymId, t)))).map(memberSettingsFromRow),
});
