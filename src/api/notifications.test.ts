import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/demo/db";
import { resetDemo } from "@/demo";
import { DEMO_ACCOUNTS, TENANT_ID } from "@/app/demoAccounts";
import type { Session } from "@/app/session";
import { now, setNow } from "@/api/clock";
import { bookSession, cancelBooking, getTrainerOptions, getTrainerSchedule } from "@/api/bookings";
import { getProgramSource, publishProgram } from "@/api/programs";
import { saveReview } from "@/api/review";
import { getWorkout, submitWorkout } from "@/api/workout";
import { asPrescribed, emptyEntries, logSet } from "@/domain/workout";
import { transferTrainer } from "@/api/assignments";
import { requestRefund } from "@/api/lifecycle";
import { decideRefund } from "@/api/refunds";
import {
  ensureTimedNotifications,
  getUnreadNotificationCount,
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/api/notifications";
import { addDays, todayIST } from "@/domain/dates";

const as = (userId: string): Session => {
  const a = DEMO_ACCOUNTS.find((x) => x.userId === userId)!;
  return { userId: a.userId, name: a.name, role: a.role, tenantId: a.tenantId, branchIds: a.branchIds, memberId: a.memberId, limits: a.limits };
};

const arjun = as("u_member_arjun");
const priya = as("u_member_priya");
const meera = as("u_trainer_meera");
const farah = as("u_trainer_farah");
const desk = as("u_desk_andheri");
const finance = as("u_finance");
const bmBandra = as("u_bm_bandra");
const owner = as("u_owner");

describe("notifications events and scoping", () => {
  beforeEach(async () => {
    setNow(null);
    await resetDemo();
  });

  afterAll(() => {
    setNow(null);
  });

  it("emits booking_confirmed + booking_made on book, and booking_canceled on cancel", async () => {
    const opts = await getTrainerOptions(arjun);
    const coach = opts.trainers[0]!;
    const sched = await getTrainerSchedule(arjun, coach.trainerId);
    const free = (sched.days[2] ?? sched.days[sched.days.length - 1]!).slots.find((s) => !s.taken)!;

    const booked = await bookSession(arjun, {
      trainerId: coach.trainerId,
      startsAt: free.startsAt,
      idempotencyKey: "ntf_bk_1",
    });

    const memberList = await listMyNotifications(arjun);
    expect(memberList.some((n) => n.sourceKey === `booking_confirmed:${booked.bookingId}`)).toBe(true);

    const deskList = await listMyNotifications(desk);
    expect(deskList.some((n) => n.sourceKey.startsWith(`booking_made:${booked.bookingId}`))).toBe(true);

    // Bandra branch manager should not receive an Andheri desk booking notification
    const bmList = await listMyNotifications(bmBandra);
    expect(bmList.some((n) => n.sourceKey.startsWith(`booking_made:${booked.bookingId}`))).toBe(false);

    await cancelBooking(arjun, {
      bookingId: booked.bookingId,
      expectedOutcome: "released",
    });
    const afterCancel = await listMyNotifications(arjun);
    expect(afterCancel.some((n) => n.sourceKey === `booking_canceled:${booked.bookingId}`)).toBe(true);
  });

  it("emits plan_published and review_shared to member", async () => {
    const src = await getProgramSource(meera, "mem_arjun");
    const days = src.current?.days ?? src.draft?.days ?? [];
    const pub = await publishProgram(meera, {
      memberId: "mem_arjun",
      name: "Strength Block B",
      startsOn: addDays(todayIST(now()), 1),
      notes: "Focus on tempo",
      days,
      key: "ntf_plan_1",
    });
    await saveReview(meera, {
      memberId: "mem_arjun",
      kind: "shared_review",
      body: "Great consistency this week.",
      key: "ntf_rev_1",
    });
    // Private note must never notify the member
    await saveReview(meera, {
      memberId: "mem_arjun",
      kind: "private_note",
      body: "Internal note only.",
      key: "ntf_priv_1",
    });

    const list = await listMyNotifications(arjun);
    expect(list.some((n) => n.sourceKey === `plan_published:${pub.id}`)).toBe(true);
    expect(list.some((n) => n.sourceKey === "review_shared:rv_ntf_rev_1")).toBe(true);
    expect(list.some((n) => n.sourceKey.includes("ntf_priv_1"))).toBe(false);
  });

  it("emits client_workout_logged and client_assigned to trainer", async () => {
    const today = todayIST(now());
    const w = await getWorkout(arjun, today);
    let entries = emptyEntries({ prescriptions: w.exercises.map((x) => x.prescription) });
    for (const x of w.exercises) {
      for (let n = 1; n <= x.prescription.sets; n++) entries = logSet(entries, x.prescription, asPrescribed(x.prescription, n));
    }
    const res = await submitWorkout(arjun, {
      date: today,
      idempotencyKey: w.idempotencyKey,
      entries,
      effort: 8,
    });
    const meeraList = await listMyNotifications(meera);
    expect(meeraList.some((n) => n.sourceKey.startsWith(`workout_logged:${res.logId}`))).toBe(true);

    const assignment = await transferTrainer(owner, {
      memberId: "mem_arjun",
      toTrainerId: "u_trainer_farah",
      reason: "Schedule change",
    });
    const farahList = await listMyNotifications(farah);
    expect(farahList.some((n) => n.sourceKey === `client_assigned:${assignment.id}`)).toBe(true);
  });

  it("emits large_refund_requested to owner/branch manager and refund_decided to branch desk", async () => {
    const inv = (await db.invoices.where("memberId").equals("mem_arjun").toArray()).find((i) => i.status === "paid");
    expect(inv).toBeTruthy();
    const req = await requestRefund(desk, {
      memberId: "mem_arjun",
      invoiceId: inv!.id,
      amountPaise: 250_000,
      reason: "Double charge",
      source: "manual",
      key: "ntf_rf_1",
    });

    const ownerList = await listMyNotifications(owner);
    expect(ownerList.some((n) => n.sourceKey.startsWith(`large_refund:${req.requestId}`))).toBe(true);
    // Bandra BM should NOT get an Andheri large refund alert
    const bmList = await listMyNotifications(bmBandra);
    expect(bmList.some((n) => n.sourceKey.startsWith(`large_refund:${req.requestId}`))).toBe(false);

    await decideRefund(finance, {
      requestId: req.requestId,
      decision: "approve",
      key: "ntf_rf_dec_1",
    });
    const deskList = await listMyNotifications(desk);
    expect(deskList.some((n) => n.sourceKey.startsWith(`refund_decided:${req.requestId}`))).toBe(true);
  });

  it("generates time-based notifications idempotently (renewal_due at 10/3/0 days, invoice_overdue, credits_expiring, client_missed_workouts, daily_summary)", async () => {
    const today = todayIST(now());
    const ms = await db.memberships.where("memberId").equals("mem_arjun").first();
    expect(ms).toBeTruthy();
    for (const days of [10, 3, 0]) {
      await db.memberships.update(ms!.id, { endsOn: addDays(today, days), status: "active" });
      await ensureTimedNotifications({ userId: "u_member_arjun", tenantId: TENANT_ID, role: "member", branchIds: [], memberId: "mem_arjun" }, now());
      await ensureTimedNotifications({ userId: "u_member_arjun", tenantId: TENANT_ID, role: "member", branchIds: [], memberId: "mem_arjun" }, now());
    }
    const arjunNotifs = await listMyNotifications(arjun);
    expect(arjunNotifs.filter((n) => n.kind === "renewal_due")).toHaveLength(3);

    const priyaNotifs = await listMyNotifications(priya);
    const overdue = priyaNotifs.find((n) => n.kind === "invoice_overdue");
    expect(overdue).toBeTruthy();
    expect(overdue!.body).not.toMatch(/\d{4}-\d{2}-\d{2}/);

    // Credits expiring within 7 days -> trainer Meera notified
    await db.creditLedger.add({
      id: "cl_exp_test",
      tenantId: TENANT_ID,
      memberId: "mem_arjun",
      kind: "purchase",
      credits: 4,
      expiresOn: addDays(today, 3),
      createdBy: "u_owner",
      createdAt: now().toISOString(),
      idempotencyKey: "cl_exp_test",
    });
    // 2 consecutive skipped workouts -> trainer Meera notified
    await db.workoutLogs.bulkPut([
      {
        id: "wl_skip_1",
        tenantId: TENANT_ID,
        memberId: "mem_arjun",
        planVersionId: "wpv_mem_arjun_1",
        weekIndex: 1,
        dayIndex: 1,
        scheduledOn: addDays(today, 50),
        status: "skipped",
        entries: [],
        enteredBy: "u_member_arjun",
        enteredByRole: "member",
        corrections: [],
        idempotencyKey: "wl_skip_1",
      },
      {
        id: "wl_skip_2",
        tenantId: TENANT_ID,
        memberId: "mem_arjun",
        planVersionId: "wpv_mem_arjun_1",
        weekIndex: 1,
        dayIndex: 2,
        scheduledOn: addDays(today, 51),
        status: "skipped",
        entries: [],
        enteredBy: "u_member_arjun",
        enteredByRole: "member",
        corrections: [],
        idempotencyKey: "wl_skip_2",
      },
    ]);
    const meeraNotifs = await listMyNotifications(meera);
    expect(meeraNotifs.some((n) => n.kind === "credits_expiring" && n.link === "/t/clients/mem_arjun")).toBe(true);
    expect(meeraNotifs.some((n) => n.kind === "client_missed_workouts" && n.link === "/t/clients/mem_arjun")).toBe(true);

    const ownerNotifs = await listMyNotifications(owner);
    const summary = ownerNotifs.find((n) => n.kind === "daily_summary");
    expect(summary).toBeTruthy();
    expect(summary!.title).not.toMatch(/^Yesterday:/);
    expect(summary!.body).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    const bmNotifs = await listMyNotifications(bmBandra);
    expect(bmNotifs.filter((n) => n.kind === "daily_summary")).toHaveLength(1);
  });

  it("emits client_pr_or_goal when a client hits a PR or reaches a goal, and isolates members", async () => {
    const today = todayIST(now());
    await db.badgeAwards.where("memberId").equals("mem_arjun").delete();
    const w = await getWorkout(arjun, today);
    let entries = emptyEntries({ prescriptions: w.exercises.map((x) => x.prescription) });
    for (const x of w.exercises) {
      for (let n = 1; n <= x.prescription.sets; n++) {
        const s = asPrescribed(x.prescription, n);
        entries = logSet(entries, x.prescription, { ...s, loadKg: (s.loadKg ?? 20) + 100 });
      }
    }
    await db.goals.add({
      id: "goal_test_pr",
      tenantId: TENANT_ID,
      memberId: "mem_arjun",
      title: "100 kg bench press",
      metric: "bench_1rm",
      baseline: 60,
      target: 80,
      unit: "kg",
      targetDate: addDays(today, 30),
      reviewEveryDays: 14,
      status: "active",
      createdBy: "u_trainer_meera",
      createdAt: now().toISOString(),
      history: [{ at: now().toISOString(), by: "u_trainer_meera", note: "Created" }],
    });
    const res = await submitWorkout(arjun, {
      date: today,
      idempotencyKey: w.idempotencyKey,
      entries,
      effort: 9,
    });
    const meeraList = await listMyNotifications(meera);
    expect(meeraList.some((n) => n.kind === "client_pr_or_goal" && n.sourceKey.startsWith(`pr:${res.logId}`))).toBe(true);

    // Member isolation: Priya never sees Arjun's notifications, and Arjun never sees Priya's
    const arjunIds = new Set((await listMyNotifications(arjun)).map((n) => n.id));
    const priyaList = await listMyNotifications(priya);
    expect(priyaList.some((n) => arjunIds.has(n.id))).toBe(false);
  });

  it("marks one or all notifications read and blocks cross-user markRead", async () => {
    const before = await getUnreadNotificationCount(arjun);
    expect(before).toBeGreaterThan(0);
    const list = await listMyNotifications(arjun);
    const unread = list.find((n) => n.readAt === null)!;
    await markNotificationRead(priya, unread.id);
    expect(await getUnreadNotificationCount(arjun)).toBe(before);
    await markNotificationRead(arjun, unread.id);
    expect(await getUnreadNotificationCount(arjun)).toBe(before - 1);
    await markAllNotificationsRead(arjun);
    expect(await getUnreadNotificationCount(arjun)).toBe(0);
  });
});
