import { boolean, foreignKey, index, integer, pgTable, primaryKey, text, unique, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { day, instant, json } from "./common";
import { branches, gyms } from "./tenancy";
import { members } from "./people";

export const checkIns = pgTable("check_ins", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  memberId: text("member_id").notNull(),
  branchId: text("branch_id").notNull(),
  membershipId: text("membership_id"),
  at: instant("at").notNull(),
  method: text("method").notNull(),
  result: text("result").notNull(),
  message: text("message"),
  visitDebited: boolean("visit_debited").notNull(),
  recordedBy: text("recorded_by").notNull(),
  overriddenBy: text("overridden_by"),
  overrideReason: text("override_reason"),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
  foreignKey({ columns: [t.gymId, t.branchId], foreignColumns: [branches.gymId, branches.id] }),
  index("check_ins_branch_at_idx").on(t.gymId, t.branchId, t.at),
  index("check_ins_member_idx").on(t.gymId, t.memberId),
]);

export const bookings = pgTable("bookings", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  memberId: text("member_id").notNull(),
  branchId: text("branch_id").notNull(),
  kind: text("kind").notNull(),
  trainerId: text("trainer_id"),
  classId: text("class_id"),
  roomId: text("room_id"),
  startsAt: instant("starts_at").notNull(),
  endsAt: instant("ends_at").notNull(),
  status: text("status").notNull(),
  creditEntryId: text("credit_entry_id"),
  slotKey: text("slot_key"),
  canceledAt: instant("canceled_at"),
  cancelReason: text("cancel_reason"),
  createdBy: text("created_by").notNull(),
  createdAt: instant("created_at").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
  foreignKey({ columns: [t.gymId, t.branchId], foreignColumns: [branches.gymId, branches.id] }),
  unique("bookings_idempotency_uq").on(t.gymId, t.idempotencyKey),
  // A03: two confirmed bookings cannot hold the same trainer and start time.
  uniqueIndex("bookings_slot_uq").on(t.gymId, t.slotKey).where(sql`${t.status} = 'booked' and ${t.slotKey} is not null`),
  index("bookings_member_idx").on(t.gymId, t.memberId),
]);

export const emailLog = pgTable("email_log", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  memberId: text("member_id"),
  userId: text("user_id"),
  bookingId: text("booking_id"),
  invoiceId: text("invoice_id"),
  template: text("template").notNull(),
  toAddress: text("to_address"),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  status: text("status").notNull(),
  channel: text("channel").notNull().default("email"),
  detail: text("detail"),
  attempts: integer("attempts"),
  lastAttemptAt: instant("last_attempt_at"),
  campaign: text("campaign"),
  sentAt: instant("sent_at").notNull(),
}, (t) => [primaryKey({ columns: [t.gymId, t.id] }), index("email_log_campaign_idx").on(t.gymId, t.campaign)]);

/** Append only: `ember_app` has INSERT and SELECT, nothing else. `gym_id` is null for platform events, which the app role never sees. */
export const auditEvents = pgTable("audit_events", {
  id: text("id").primaryKey(),
  gymId: text("gym_id").references(() => gyms.id),
  actorId: text("actor_id").notNull(),
  actorRole: text("actor_role").notNull(),
  at: instant("at").notNull(),
  action: text("action").notNull(),
  reason: text("reason"),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  memberId: text("member_id"),
  details: json<Record<string, unknown>>("details"),
}, (t) => [index("audit_events_gym_at_idx").on(t.gymId, t.at)]);

/** A group class (release 2 screens; tables exist now so there is no second migration). `series_id` is set for occurrences of a recurring class. */
export const classSeries = pgTable("class_series", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  branchId: text("branch_id").notNull(),
  name: text("name").notNull(),
  trainerId: text("trainer_id"),
  roomId: text("room_id"),
  rrule: text("rrule").notNull(),
  startsOn: day("starts_on").notNull(),
  endsOn: day("ends_on"),
  capacity: integer("capacity").notNull(),
  waitlistEnabled: boolean("waitlist_enabled").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.branchId], foreignColumns: [branches.gymId, branches.id] }),
]);

export const classes = pgTable("classes", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  seriesId: text("series_id"),
  branchId: text("branch_id").notNull(),
  name: text("name").notNull(),
  trainerId: text("trainer_id"),
  roomId: text("room_id"),
  startsAt: instant("starts_at").notNull(),
  endsAt: instant("ends_at").notNull(),
  capacity: integer("capacity").notNull(),
  waitlistEnabled: boolean("waitlist_enabled").notNull(),
  status: text("status").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.branchId], foreignColumns: [branches.gymId, branches.id] }),
  foreignKey({ columns: [t.gymId, t.seriesId], foreignColumns: [classSeries.gymId, classSeries.id] }),
  index("classes_start_idx").on(t.gymId, t.startsAt),
]);

export const waitlistEntries = pgTable("waitlist_entries", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  classId: text("class_id").notNull(),
  memberId: text("member_id").notNull(),
  position: integer("position").notNull(),
  offeredAt: instant("offered_at"),
  status: text("status").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.classId], foreignColumns: [classes.gymId, classes.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
  unique("waitlist_one_place_uq").on(t.gymId, t.classId, t.memberId),
]);

export const leads = pgTable("leads", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  source: text("source"),
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
  stage: text("stage").notNull(),
  assignedStaffId: text("assigned_staff_id"),
  trialAt: instant("trial_at"),
  followUpOn: day("follow_up_on"),
  convertedMemberId: text("converted_member_id"),
  createdAt: instant("created_at").notNull(),
}, (t) => [primaryKey({ columns: [t.gymId, t.id] })]);

export const leadEvents = pgTable("lead_events", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  leadId: text("lead_id").notNull(),
  at: instant("at").notNull(),
  kind: text("kind").notNull(),
  actorId: text("actor_id"),
  detail: json<Record<string, unknown>>("detail"),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.leadId], foreignColumns: [leads.gymId, leads.id] }),
]);

export const notifications = pgTable("notifications", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  recipientUserId: text("recipient_user_id").notNull(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  body: text("body"),
  link: text("link").notNull(),
  createdAt: instant("created_at").notNull(),
  readAt: instant("read_at"),
  sourceKey: text("source_key").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  unique("notifications_source_key_uq").on(t.gymId, t.sourceKey),
  index("notifications_recipient_idx").on(t.gymId, t.recipientUserId, t.createdAt),
]);
