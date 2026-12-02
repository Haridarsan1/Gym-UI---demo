import { boolean, doublePrecision, foreignKey, index, integer, pgTable, primaryKey, text, unique } from "drizzle-orm/pg-core";
import { day, instant, json } from "./common";
import { gyms } from "./tenancy";
import { members } from "./people";
import type { WorkoutLog, WorkoutPlanVersion } from "@/domain/types";

/** `gym_id` is null for the exercises that ship with Ember: every gym can read them, none can change them. */
export const exercises = pgTable("exercises", {
  id: text("id").primaryKey(),
  gymId: text("gym_id").references(() => gyms.id),
  name: text("name").notNull(),
  category: text("category").notNull(),
  muscleGroups: json<string[]>("muscle_groups").notNull(),
  equipment: json<string[]>("equipment").notNull(),
  instructions: text("instructions").notNull(),
  mediaUrl: text("media_url"),
  substitutionIds: json<string[]>("substitution_ids").notNull(),
  archived: boolean("archived").notNull(),
  createdBy: text("created_by"),
}, (t) => [index("exercises_gym_idx").on(t.gymId)]);

/** Published versions never change; the days are `jsonb` until plans are normalised into days and prescriptions. */
export const workoutPlanVersions = pgTable("workout_plan_versions", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  memberId: text("member_id").notNull(),
  programId: text("program_id").notNull(),
  versionNumber: integer("version_number").notNull(),
  name: text("name").notNull(),
  status: text("status").notNull(),
  startsOn: day("starts_on").notNull(),
  publishedAt: instant("published_at"),
  authorId: text("author_id").notNull(),
  notes: text("notes"),
  days: json<WorkoutPlanVersion["days"]>("days").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
  index("plan_versions_member_idx").on(t.gymId, t.memberId),
]);

export const workoutLogs = pgTable("workout_logs", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  memberId: text("member_id").notNull(),
  planVersionId: text("plan_version_id").notNull(),
  weekIndex: integer("week_index").notNull(),
  dayIndex: integer("day_index").notNull(),
  scheduledOn: day("scheduled_on").notNull(),
  status: text("status").notNull(),
  startedAt: instant("started_at"),
  completedAt: instant("completed_at"),
  entries: json<WorkoutLog["entries"]>("entries").notNull(),
  effort: doublePrecision("effort"),
  notes: text("notes"),
  feedback: json<NonNullable<WorkoutLog["feedback"]>>("feedback"),
  enteredBy: text("entered_by").notNull(),
  enteredByRole: text("entered_by_role").notNull(),
  corrections: json<WorkoutLog["corrections"]>("corrections").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
  unique("workout_logs_idempotency_uq").on(t.gymId, t.idempotencyKey),
  index("workout_logs_member_idx").on(t.gymId, t.memberId),
]);

export const trainerReviews = pgTable("trainer_reviews", {
  gymId: text("gym_id").notNull().references(() => gyms.id),
  id: text("id").notNull(),
  memberId: text("member_id").notNull(),
  kind: text("kind").notNull(),
  authorId: text("author_id").notNull(),
  body: text("body").notNull(),
  effort: integer("effort"),
  recovery: integer("recovery"),
  obstacles: text("obstacles"),
  followUpOn: day("follow_up_on"),
  createdAt: instant("created_at").notNull(),
  readByMemberAt: instant("read_by_member_at"),
}, (t) => [
  primaryKey({ columns: [t.gymId, t.id] }),
  foreignKey({ columns: [t.gymId, t.memberId], foreignColumns: [members.gymId, members.id] }),
]);
