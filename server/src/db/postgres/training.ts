import { and, eq, inArray, isNull, or } from "drizzle-orm";
import type { BookingRepo, CreditLedgerRepo, ExerciseRepo, PlanVersionRepo, ReviewRepo, TrainerAssignmentRepo, WorkoutLogRepo } from "@/api/repo/ports";
import * as s from "@server/db/schema";
import type { Run } from "@server/db/postgres/client";
import { assignmentFromRow, bookingFromRow, creditFromRow, exerciseFromRow, planVersionFromRow, reviewFromRow, workoutLogFromRow } from "@server/db/postgres/rows";

export const trainerAssignments = (t: string, run: Run): TrainerAssignmentRepo => ({
  listForMember: async (memberId) => (await run((tx) => tx.select().from(s.trainerAssignments).where(and(eq(s.trainerAssignments.gymId, t), eq(s.trainerAssignments.memberId, memberId))))).map(assignmentFromRow),
  listForTrainer: async (trainerId) => (await run((tx) => tx.select().from(s.trainerAssignments).where(and(eq(s.trainerAssignments.gymId, t), eq(s.trainerAssignments.trainerId, trainerId))))).map(assignmentFromRow),
});

export const planVersions = (t: string, run: Run): PlanVersionRepo => ({
  listPublishedForMember: async (memberId) =>
    (await run((tx) => tx.select().from(s.workoutPlanVersions).where(and(eq(s.workoutPlanVersions.gymId, t), eq(s.workoutPlanVersions.memberId, memberId), eq(s.workoutPlanVersions.status, "published"))))).map(planVersionFromRow),
});

export const workoutLogs = (t: string, run: Run): WorkoutLogRepo => ({
  listForMember: async (memberId) => (await run((tx) => tx.select().from(s.workoutLogs).where(and(eq(s.workoutLogs.gymId, t), eq(s.workoutLogs.memberId, memberId))))).map(workoutLogFromRow),
});

export const creditLedger = (t: string, run: Run): CreditLedgerRepo => ({
  listForMember: async (memberId) => (await run((tx) => tx.select().from(s.creditLedger).where(and(eq(s.creditLedger.gymId, t), eq(s.creditLedger.memberId, memberId))))).map(creditFromRow),
});

export const bookings = (t: string, run: Run): BookingRepo => ({
  get: async (id) => (await run((tx) => tx.select().from(s.bookings).where(and(eq(s.bookings.gymId, t), eq(s.bookings.id, id))))).map(bookingFromRow)[0],
  listForMember: async (memberId) => (await run((tx) => tx.select().from(s.bookings).where(and(eq(s.bookings.gymId, t), eq(s.bookings.memberId, memberId))))).map(bookingFromRow),
});

export const reviews = (t: string, run: Run): ReviewRepo => ({
  listForMember: async (memberId) => (await run((tx) => tx.select().from(s.trainerReviews).where(and(eq(s.trainerReviews.gymId, t), eq(s.trainerReviews.memberId, memberId))))).map(reviewFromRow),
});

export const exercises = (t: string, run: Run): ExerciseRepo => ({
  // A gym’s own exercises and Ember’s shared library (no gym). In the order asked, `undefined` for an id that is not visible.
  getMany: async (ids) => {
    if (!ids.length) return [];
    const rows = await run((tx) => tx.select().from(s.exercises).where(and(inArray(s.exercises.id, ids), or(isNull(s.exercises.gymId), eq(s.exercises.gymId, t)))));
    const byId = new Map(rows.map((r) => [r.id, exerciseFromRow(r)]));
    return ids.map((id) => byId.get(id));
  },
});
