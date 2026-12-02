import { db } from "@/demo/db";
import type { InvoiceRepo, MembershipRepo, PaymentRepo } from "@/api/repo/ports";
import { TenantMismatchError } from "@/api/repo/ports";
import { own, ownAll } from "@/api/repo/dexie/scope";

export const memberships = (t: string): MembershipRepo => ({
  listForMember: async (memberId) => ownAll(t, await db.memberships.where("memberId").equals(memberId).toArray()),
  listForMembers: async (memberIds) => ownAll(t, await db.memberships.where("memberId").anyOf(memberIds).toArray()),
  update: async (id, patch) => {
    if (!own(t, await db.memberships.get(id))) throw new TenantMismatchError("Membership");
    await db.memberships.update(id, patch);
  },
});

export const invoices = (t: string): InvoiceRepo => ({
  listForMember: async (memberId) => ownAll(t, await db.invoices.where("memberId").equals(memberId).toArray()),
});

export const payments = (t: string): PaymentRepo => ({
  listForMember: async (memberId) => ownAll(t, await db.payments.where("memberId").equals(memberId).toArray()),
});
