import { boolean, foreignKey, index, integer, pgTable, primaryKey, text, unique } from "drizzle-orm/pg-core";
import { day, instant, json, paise } from "./common";
import { branches, gyms } from "./tenancy";
import { members } from "./people";
import type { Invoice, Membership, Payment } from "@/domain/types";

export const memberships = pgTable("memberships", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  memberId: text("member_id").notNull(),
  planId: text("plan_id").notNull(),
  terms: json<Membership["terms"]>("terms").notNull(),
  status: text("status").notNull(),
  startsOn: day("starts_on").notNull(),
  endsOn: day("ends_on"),
  visitsRemaining: integer("visits_remaining"),
  freezes: json<Membership["freezes"]>("freezes").notNull(),
  graceUntil: day("grace_until"),
  graceDays: integer("grace_days"),
  canceledEffectiveOn: day("canceled_effective_on"),
  cancelReason: text("cancel_reason"),
  autoRenew: boolean("auto_renew").notNull(),
  autoRenewMethod: text("auto_renew_method"),
  renewsMembershipId: text("renews_membership_id"),
  upgradeOf: text("upgrade_of"),
  invoiceId: text("invoice_id"),
  createdAt: instant("created_at").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
  index("memberships_member_idx").on(t.gymId, t.memberId),
]);

export const invoices = pgTable("invoices", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  number: text("number").notNull(),
  memberId: text("member_id").notNull(),
  membershipId: text("membership_id"),
  branchId: text("branch_id").notNull(),
  placeOfSupply: text("place_of_supply").notNull(),
  issuedOn: day("issued_on").notNull(),
  dueOn: day("due_on").notNull(),
  lines: json<Invoice["lines"]>("lines").notNull(),
  discountPaise: paise("discount_paise").notNull(),
  subtotalPaise: paise("subtotal_paise").notNull(),
  taxPaise: paise("tax_paise").notNull(),
  totalPaise: paise("total_paise").notNull(),
  status: text("status").notNull(),
  purpose: json<NonNullable<Invoice["purpose"]>>("purpose"),
  createdAt: instant("created_at").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
  foreignKey({ columns: [t.gymId, t.branchId], foreignColumns: [branches.gymId, branches.id] }),
  unique("invoices_number_uq").on(t.gymId, t.number),
  index("invoices_member_idx").on(t.gymId, t.memberId),
]);

export const payments = pgTable("payments", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  invoiceId: text("invoice_id").notNull(),
  memberId: text("member_id").notNull(),
  branchId: text("branch_id").notNull(),
  method: text("method").notNull(),
  amountPaise: paise("amount_paise").notNull(),
  status: text("status").notNull(),
  receivedAt: instant("received_at").notNull(),
  receivedBy: text("received_by"),
  receiptNumber: text("receipt_number"),
  reference: text("reference"),
  gatewayEventId: text("gateway_event_id"),
  failureReason: text("failure_reason"),
  idempotencyKey: text("idempotency_key").notNull(),
  reconciliation: json<Payment["reconciliation"]>("reconciliation").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.invoiceId], foreignColumns: [invoices.gymId, invoices.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
  foreignKey({ columns: [t.gymId, t.branchId], foreignColumns: [branches.gymId, branches.id] }),
  unique("payments_idempotency_uq").on(t.gymId, t.idempotencyKey),
  index("payments_member_idx").on(t.gymId, t.memberId),
]);

/** Append only: `ember_app` has INSERT and SELECT, nothing else (the balance is computed from the entries). */
export const creditLedger = pgTable("credit_ledger", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  memberId: text("member_id").notNull(),
  membershipId: text("membership_id"),
  kind: text("kind").notNull(),
  credits: integer("credits").notNull(),
  direction: text("direction"),
  bookingId: text("booking_id"),
  refEntryId: text("ref_entry_id"),
  expiresOn: day("expires_on"),
  reason: text("reason"),
  createdBy: text("created_by").notNull(),
  createdAt: instant("created_at").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
  unique("credit_ledger_idempotency_uq").on(t.gymId, t.idempotencyKey),
  index("credit_ledger_member_idx").on(t.gymId, t.memberId),
]);
