import { boolean, index, integer, pgTable, primaryKey, text, unique } from "drizzle-orm/pg-core";
import { instant, json } from "./common";
import type { Tenant, Branch, StaffRole, User } from "@/domain/types";

/** The gym. Its `id` is the `gym_id` every other table carries. */
export const gyms = pgTable("gyms", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  legalName: text("legal_name"),
  gstin: text("gstin"),
  logoUrl: text("logo_url"),
  address: text("address"),
  emailTemplates: json<NonNullable<Tenant["emailTemplates"]>>("email_templates"),
  whatsappTemplates: json<NonNullable<Tenant["whatsappTemplates"]>>("whatsapp_templates"),
  ptPricing: json<NonNullable<Tenant["ptPricing"]>>("pt_pricing"),
  currency: text("currency").notNull(),
  timeZone: text("time_zone").notNull(),
  subscription: json<Tenant["subscription"]>("subscription").notNull(),
  createdAt: instant("created_at").notNull(),
});

/**
 * A login. `gym_id` is null for Ember administrators. Unlike every other table the primary key is `id` alone: a login is found by its id before its gym
 * is known (`ember_user_by_id`). Shared identity across gyms arrives with auth (BACKEND.md).
 */
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  gymId: text("gym_id").references(() => gyms.id),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  role: text("role").notNull(),
  status: text("status").notNull(),
  mfaEnabled: boolean("mfa_enabled").notNull(),
  memberId: text("member_id"),
  login: json<NonNullable<User["login"]>>("login"),
  createdAt: instant("created_at").notNull(),
}, (t) => [index("users_gym_idx").on(t.gymId)]);

export const branches = pgTable("branches", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  address: text("address"),
  stateCode: text("state_code").notNull(),
  invoicePrefix: text("invoice_prefix").notNull(),
  hours: json<Branch["hours"]>("hours").notNull(),
  rooms: json<Branch["rooms"]>("rooms").notNull(),
  active: boolean("active").notNull(),
}, (t) => [primaryKey({ columns: [t.gymId, t.id] })]);

export const staffRoles = pgTable("staff_roles", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  userId: text("user_id").notNull().references(() => users.id),
  role: text("role").notNull(),
  branchIds: json<StaffRole["branchIds"]>("branch_ids").notNull(),
  limits: json<StaffRole["limits"]>("limits").notNull(),
}, (t) => [primaryKey({ columns: [t.gymId, t.id] }), index("staff_roles_user_idx").on(t.gymId, t.userId)]);

/** One row per gym: the gym's rules for booking, streaks, freezes, grace and check-in (M4). */
export const gymPolicies = pgTable("gym_policies", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  cancellationCutoffHours: integer("cancellation_cutoff_hours").notNull(),
  lateCancelConsumesCredit: boolean("late_cancel_consumes_credit").notNull(),
  noShowConsumesCredit: boolean("no_show_consumes_credit").notNull(),
  streakThresholdPercent: integer("streak_threshold_percent").notNull(),
  bookingHorizonDays: integer("booking_horizon_days").notNull(),
  sessionMinutes: integer("session_minutes").notNull(),
  membersMayChooseTrainer: boolean("members_may_choose_trainer").notNull(),
  reviewCadenceDays: integer("review_cadence_days").notNull(),
  missedWorkoutsThreshold: integer("missed_workouts_threshold").notNull(),
  missedWorkoutsWindowDays: integer("missed_workouts_window_days").notNull(),
  creditExpiryWarningDays: integer("credit_expiry_warning_days").notNull(),
  noShowAfterMinutes: integer("no_show_after_minutes").notNull(),
  markWindowHours: integer("mark_window_hours").notNull(),
  partialPaymentsEnabled: boolean("partial_payments_enabled").notNull(),
  freezeMinDays: integer("freeze_min_days").notNull(),
  freezeMaxDays: integer("freeze_max_days").notNull(),
  maxFreezesPerMembership: integer("max_freezes_per_membership").notNull(),
  cancellationFeePaise: integer("cancellation_fee_paise").notNull(),
  repeatScanWindowMinutes: integer("repeat_scan_window_minutes").notNull(),
  graceDays: integer("grace_days").notNull(),
  reminderGapDays: integer("reminder_gap_days").notNull(),
}, (t) => [primaryKey({ columns: [t.gymId, t.id] }), unique("gym_policies_one_per_gym").on(t.gymId)]);
