import { and, eq, inArray } from "drizzle-orm";
import type { InvoiceRepo, MembershipRepo, PaymentRepo } from "@/api/repo/ports";
import { TenantMismatchError } from "@/api/repo/ports";
import * as s from "@server/db/schema";
import type { Run } from "@server/db/postgres/client";
import { applyPatch } from "@server/db/postgres/scope";
import { invoiceFromRow, membershipFromRow, membershipToRow, paymentFromRow } from "@server/db/postgres/rows";

export const memberships = (t: string, run: Run): MembershipRepo => ({
  listForMember: async (memberId) => (await run((tx) => tx.select().from(s.memberships).where(and(eq(s.memberships.gymId, t), eq(s.memberships.memberId, memberId))))).map(membershipFromRow),
  listForMembers: async (memberIds) => (memberIds.length ? (await run((tx) => tx.select().from(s.memberships).where(and(eq(s.memberships.gymId, t), inArray(s.memberships.memberId, memberIds))))).map(membershipFromRow) : []),
  update: async (id, patch) => {
    await run(async (tx) => {
      const [r] = await tx.select().from(s.memberships).where(and(eq(s.memberships.gymId, t), eq(s.memberships.id, id))).for("update");
      if (!r) throw new TenantMismatchError("Membership");
      const { id: _id, gymId: _gym, ...next } = membershipToRow(applyPatch(membershipFromRow(r), patch));
      await tx.update(s.memberships).set(next).where(and(eq(s.memberships.gymId, t), eq(s.memberships.id, id)));
    });
  },
});

export const invoices = (t: string, run: Run): InvoiceRepo => ({
  listForMember: async (memberId) => (await run((tx) => tx.select().from(s.invoices).where(and(eq(s.invoices.gymId, t), eq(s.invoices.memberId, memberId))))).map(invoiceFromRow),
});

export const payments = (t: string, run: Run): PaymentRepo => ({
  listForMember: async (memberId) => (await run((tx) => tx.select().from(s.payments).where(and(eq(s.payments.gymId, t), eq(s.payments.memberId, memberId))))).map(paymentFromRow),
});
