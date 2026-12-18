import { db } from "@/demo/db";
import type { BookingRepo, CreditLedgerRepo, ExerciseRepo, PlanVersionRepo, ReviewRepo, TrainerAssignmentRepo, WorkoutLogRepo } from "@/api/repo/ports";
import { own, ownAll } from "@/api/repo/dexie/scope";

export const trainerAssignments = (t: string): TrainerAssignmentRepo => ({
  listForMember: async (memberId) => ownAll(t, await db.trainerAssignments.where("memberId").equals(memberId).toArray()),
  listForTrainer: async (trainerId) => ownAll(t, await db.trainerAssignments.where("trainerId").equals(trainerId).toArray()),
});

export const planVersions = (t: string): PlanVersionRepo => ({
  listPublishedForMember: async (memberId) => ownAll(t, await db.workoutPlanVersions.where("memberId").equals(memberId).filter((v) => v.status === "published").toArray()),
});

export const workoutLogs = (t: string): WorkoutLogRepo => ({
  listForMember: async (memberId) => ownAll(t, await db.workoutLogs.where("memberId").equals(memberId).toArray()),
});

export const creditLedger = (t: string): CreditLedgerRepo => ({
  listForMember: async (memberId) => ownAll(t, await db.creditLedger.where("memberId").equals(memberId).toArray()),
});

export const bookings = (t: string): BookingRepo => ({
  get: async (id) => own(t, await db.bookings.get(id)),
  listForMember: async (memberId) => ownAll(t, await db.bookings.where("memberId").equals(memberId).toArray()),
});

export const reviews = (t: string): ReviewRepo => ({
  listForMember: async (memberId) => ownAll(t, await db.trainerReviews.where("memberId").equals(memberId).toArray()),
});

export const exercises = (t: string): ExerciseRepo => ({
  getMany: async (ids) => (await db.exercises.bulkGet(ids)).map((e) => (e && (e.tenantId === null || e.tenantId === t) ? e : undefined)),
});
