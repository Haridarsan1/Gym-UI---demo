import { db } from "@/demo/db";
import { assertCan } from "@/api/context";
import { openMember } from "@/api/member";
import type { Session } from "@/app/session";
import { weekStart, addDays, daysBetween, istDateOf } from "@/domain/dates";
import { effectiveMeasurements, MEMBER_MEASUREMENTS, STRENGTH_METRICS, TARGET_REACHED, goalProgress, strengthSeries, targetReachedAt } from "@/domain/progress";
import type { Goal, Measurement, WorkoutLog } from "@/domain/types";

const MEASURED = new Set<string>(MEMBER_MEASUREMENTS.map((m) => m.kind));
const finished = (l: { status: string }) => l.status === "completed" || l.status === "partial";

/** Where a goal stands now: the latest reading, the best lift, or the recent weekly pace. Unknown metrics have no reading. */
export function currentFor(metric: string, readings: Measurement[], logs: Array<Pick<WorkoutLog, "status" | "scheduledOn" | "entries">>, today: string): number | undefined {
  if (MEASURED.has(metric)) return readings.filter((r) => r.kind === metric && r.value !== undefined && r.measuredOn <= today).sort((a, b) => a.measuredOn.localeCompare(b.measuredOn)).at(-1)?.value;
  const ids = STRENGTH_METRICS[metric];
  if (ids) {
    const loads = [...ids.flatMap((id) => strengthSeries(logs, id).map((p) => p.value)), ...readings.filter((r) => r.kind === "strength_benchmark" && ids.includes(r.exerciseId ?? "")).map((r) => r.value ?? 0)];
    return loads.length ? Math.max(...loads) : undefined;
  }
  if (metric === "sessions_per_week") {
    const thisWeek = weekStart(today);
    const from = addDays(thisWeek, -28);
    const n = logs.filter((l) => finished(l) && l.scheduledOn >= from && l.scheduledOn < thisWeek).length;
    return Math.round((n / 4) * 10) / 10;
  }
  return undefined;
}

/**
 * One rule for every kind of goal (weight, measurement, strength, sessions): when a reading or a workout first reaches an
 * active goal’s target, a “Target reached” note goes into the goal’s history, and the goal stays Active. Only the trainer
 * confirms Achieved, in a review. Returns the goals reached for the first time just now. Run inside the caller’s transaction.
 */
export async function recordTargetsReached(args: { memberId: string; userId: string; nowIso: string; today: string; readings: Measurement[]; logs: Array<Pick<WorkoutLog, "status" | "scheduledOn" | "entries">>; describe: (g: Goal, current: number) => string; only?: (g: Goal) => boolean }): Promise<Goal[]> {
  const { memberId, userId, nowIso, today, readings, logs, describe, only } = args;
  const reached: Goal[] = [];
  for (const g of (await db.goals.where("memberId").equals(memberId).toArray()).filter((x) => x.status === "active" && !targetReachedAt(x.history) && (!only || only(x)))) {
    const current = currentFor(g.metric, readings, logs, today);
    if (current === undefined || !goalProgress(g, current).reached) continue;
    const updated = { ...g, history: [...g.history, { at: nowIso, by: userId, note: `${TARGET_REACHED} ${describe(g, current)}` }] };
    await db.goals.update(g.id, { history: updated.history });
    reached.push(updated);
  }
  return reached;
}

// A goal as the member sees it. Lives here, not in progress.ts, so Home can load it without the forms’ schemas.
export interface GoalView {
  id: string;
  title: string;
  status: Goal["status"];
  unit: string;
  baseline?: number;
  target: number;
  targetDate: string;
  /** Days to the target date; negative once it has passed. */
  daysLeft: number;
  current?: number;
  fraction: number | null;
  /** The metric the goal is measured on, so Progress can show its chart first. */
  metric: string;
  /** When a reading or workout first reached the target. The goal stays Active until the trainer confirms Achieved. */
  targetReachedOn?: string;
  achievedOn?: string;
  history: Array<{ date: string; note: string }>;
}

export function goalView(g: Goal, today: string, readings: Measurement[], logs: Parameters<typeof strengthSeries>[0]): GoalView {
  const current = currentFor(g.metric, readings, logs, today);
  const p = goalProgress(g, current);
  const last = g.history.at(-1);
  const reachedAt = g.status === "active" ? targetReachedAt(g.history) : undefined;
  return {
    id: g.id, title: g.title, metric: g.metric, status: g.status, unit: g.unit, baseline: g.baseline, target: g.target, targetDate: g.targetDate, daysLeft: daysBetween(today, g.targetDate), current,
    fraction: g.status === "achieved" ? 1 : p.fraction, targetReachedOn: reachedAt ? istDateOf(reachedAt) : undefined,
    achievedOn: g.status === "achieved" && last ? istDateOf(last.at) : undefined, history: g.history.map((h) => ({ date: istDateOf(h.at), note: h.note })),
  };
}

/** The goal Home shows: the soonest active one, or none. Reads only what the goal needs. */
export async function getHomeGoal(session: Session | null): Promise<GoalView | null> {
  const c = await openMember(session);
  for (const a of ["goal.read", "measurement.read", "workoutlog.read"] as const) assertCan(c.principal, a, c.resource);
  const [goals, rows, logs] = await Promise.all([
    db.goals.where("memberId").equals(c.memberId).filter((g) => g.status === "active").toArray(),
    db.measurements.where("memberId").equals(c.memberId).toArray(),
    db.workoutLogs.where("memberId").equals(c.memberId).toArray(),
  ]);
  const readings = effectiveMeasurements(rows.filter((r) => r.kind !== "progress_photo"));
  const views = goals.map((g) => goalView(g, c.today, readings, logs)).sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  return views[0] ?? null;
}
