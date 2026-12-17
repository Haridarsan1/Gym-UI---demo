import { boolean, foreignKey, index, pgTable, primaryKey, text, uniqueIndex } from "drizzle-orm/pg-core";
import { day, instant, json } from "./common";
import { branches, gyms } from "./tenancy";
import type { Member } from "@/domain/types";

export const members = pgTable("members", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  userId: text("user_id"),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  dateOfBirth: day("date_of_birth"),
  gender: text("gender"),
  homeBranchId: text("home_branch_id").notNull(),
  joinedOn: day("joined_on").notNull(),
  qrToken: text("qr_token").notNull(),
  emergencyContact: json<NonNullable<Member["emergencyContact"]>>("emergency_contact"),
  leadSource: text("lead_source"),
  sharesContactWith: json<NonNullable<Member["sharesContactWith"]>>("shares_contact_with"),
  importBatchId: text("import_batch_id"),
  /** Interim: the invitation as the domain holds it, token included. The server will keep only the hash (BACKEND.md section 8). */
  appInvite: json<NonNullable<Member["appInvite"]>>("app_invite"),
  /** sha256 of the invitation token, hex. The cross-gym lookup `ember_member_by_invite_token` compares this, never the token. */
  inviteTokenHash: text("invite_token_hash"),
  archivedAt: instant("archived_at"),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.homeBranchId], foreignColumns: [branches.gymId, branches.id] }),
  uniqueIndex("members_qr_token_uq").on(t.gymId, t.qrToken),
  index("members_invite_hash_idx").on(t.inviteTokenHash),
  index("members_branch_idx").on(t.gymId, t.homeBranchId),
]);

export const consents = pgTable("consents", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  memberId: text("member_id").notNull(),
  scope: text("scope").notNull(),
  grantedAt: instant("granted_at").notNull(),
  withdrawnAt: instant("withdrawn_at"),
  noticeVersion: text("notice_version").notNull(),
  recordedBy: text("recorded_by").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
]);

export const trainerAssignments = pgTable("trainer_assignments", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  memberId: text("member_id").notNull(),
  trainerId: text("trainer_id").notNull(),
  effectiveFrom: day("effective_from").notNull(),
  effectiveTo: day("effective_to"),
  assignedBy: text("assigned_by").notNull(),
  reason: text("reason"),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
]);

export const memberSettings = pgTable("member_settings", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  memberId: text("member_id").notNull(),
  email: json<{ bookingReminders: boolean; workoutUpdates: boolean; renewalReminders: boolean; inactivityPrompts: boolean }>("email").notNull(),
  soundOn: boolean("sound_on").notNull(),
  hapticsOn: boolean("haptics_on").notNull(),
  updatedAt: instant("updated_at").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
]);
