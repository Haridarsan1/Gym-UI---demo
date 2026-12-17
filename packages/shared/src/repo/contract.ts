import { beforeEach, describe, expect, it } from "vitest";
import { TenantMismatchError, type Repos } from "@/api/repo/ports";
import type { AuditEvent, Booking, Branch, CheckIn, Consent, CreditLedgerEntry, EmailLogEntry, Exercise, GymPolicies, Invoice, Member, Membership, Notification, Payment, StaffRole, Tenant, TrainerAssignment, TrainerReview, User, WorkoutLog, WorkoutPlanVersion } from "@/domain/types";

/**
 * The behaviour every repository implementation must have. It is written once, against the `Repos` interface, and run against Dexie now
 * (`dexie.contract.test.ts`) and against Postgres later. Two gyms, A and B, hold similar rows; the point of almost every case is that gym A’s
 * repositories never show, change or create anything of gym B’s.
 */
export interface Fixtures {
  tenants: Tenant[]; users: User[]; staffRoles: StaffRole[]; members: Member[]; consents: Consent[]; branches: Branch[]; memberships: Membership[];
  invoices: Invoice[]; payments: Payment[]; checkIns: CheckIn[]; emailLog: EmailLogEntry[]; gymPolicies: GymPolicies[];
  trainerAssignments: TrainerAssignment[]; workoutPlanVersions: WorkoutPlanVersion[]; workoutLogs: WorkoutLog[]; creditLedger: CreditLedgerEntry[]; bookings: Booking[]; trainerReviews: TrainerReview[]; exercises: Exercise[];
}

export interface RepoHarness {
  repos: Repos;
  /** Empties everything. */
  reset(): Promise<void>;
  /** Puts rows in directly, the way the implementation stores them. */
  seed(f: Fixtures): Promise<void>;
  /** How many audit events one gym has, read without the repositories under test. */
  auditCount(tenantId: string): Promise<number>;
}

const A = "gym_a";
const B = "gym_b";
const at = "2026-11-17T06:30:00.000Z";

const tenant = (id: string): Tenant => ({ id, name: id, slug: id, currency: "INR", timeZone: "Asia/Kolkata", subscription: { state: "paid", saasPlanId: "plan_x" }, createdAt: at });
const user = (id: string, tenantId: string | null, role: User["role"], memberId?: string): User => ({ id, tenantId, name: id, role, status: "active", mfaEnabled: false, memberId, createdAt: at });
const branch = (id: string, tenantId: string): Branch => ({ id, tenantId, name: id, city: "Mumbai", stateCode: "27", invoicePrefix: "TEST1", hours: [], rooms: [], active: true });
const member = (id: string, tenantId: string, over: Partial<Member> = {}): Member => ({ id, tenantId, name: id, phone: "9820000000", homeBranchId: tenantId === A ? "br_a" : "br_b", joinedOn: "2026-01-01", qrToken: `qr-${id}-token`, ...over });
const membership = (id: string, tenantId: string, memberId: string): Membership => ({
  id, tenantId, memberId, planId: "pl", terms: { name: "Monthly", kind: "time", pricePaise: 100, taxRateBp: 1800, branchIds: [] }, status: "active", startsOn: "2026-11-01", visitsRemaining: null, freezes: [], autoRenew: false, createdAt: at,
});
const invoice = (id: string, tenantId: string, memberId: string): Invoice => ({
  id, tenantId, number: id, memberId, branchId: tenantId === A ? "br_a" : "br_b", placeOfSupply: "27", issuedOn: "2026-11-01", dueOn: "2026-11-08",
  lines: [{ description: "x", quantity: 1, unitPaise: 100, taxRateBp: 0 }], discountPaise: 0, subtotalPaise: 100, taxPaise: 0, totalPaise: 100, status: "open", createdAt: at,
});
const payment = (id: string, tenantId: string, memberId: string, invoiceId: string): Payment => ({
  id, tenantId, invoiceId, memberId, branchId: tenantId === A ? "br_a" : "br_b", method: "cash", amountPaise: 100, status: "succeeded", receivedAt: at, idempotencyKey: `idem-${id}`, reconciliation: { status: "unmatched" },
});
const checkIn = (id: string, tenantId: string, memberId: string, over: Partial<CheckIn> = {}): CheckIn => ({
  id, tenantId, memberId, branchId: tenantId === A ? "br_a" : "br_b", at, method: "desk", result: "allowed", visitDebited: false, recordedBy: tenantId === A ? "u_desk_a" : "u_desk_b", ...over,
});
const consent = (id: string, tenantId: string, memberId: string): Consent => ({ id, tenantId, memberId, scope: "photos", grantedAt: at, noticeVersion: "1", recordedBy: "u" });
const staffRole = (id: string, tenantId: string, userId: string): StaffRole => ({ id, tenantId, userId, role: "front_desk", branchIds: [tenantId === A ? "br_a" : "br_b"], limits: { refundLimitPaise: 0, canOverrideCheckIn: false, maxDiscountBp: 0, canViewClientHealth: false } });
const email = (id: string, tenantId: string, campaign: string): EmailLogEntry => ({ id, tenantId, template: "member_invite", subject: "s", body: "b", status: "sent", channel: "email", campaign, sentAt: at });
const policies = (id: string, tenantId: string, graceDays: number): GymPolicies => ({
  id, tenantId, cancellationCutoffHours: 12, lateCancelConsumesCredit: true, noShowConsumesCredit: true, streakThresholdPercent: 75, bookingHorizonDays: 14, sessionMinutes: 60,
  membersMayChooseTrainer: false, reviewCadenceDays: 28, missedWorkoutsThreshold: 2, missedWorkoutsWindowDays: 7, creditExpiryWarningDays: 14, noShowAfterMinutes: 10, markWindowHours: 48,
  partialPaymentsEnabled: false, freezeMinDays: 7, freezeMaxDays: 30, maxFreezesPerMembership: 2, cancellationFeePaise: 0, repeatScanWindowMinutes: 10, graceDays, reminderGapDays: 3,
});
const assignment = (id: string, tenantId: string, memberId: string): TrainerAssignment => ({ id, tenantId, memberId, trainerId: "u_trainer", effectiveFrom: "2026-01-01", assignedBy: "u" });
const planVersion = (id: string, tenantId: string, memberId: string, status: WorkoutPlanVersion["status"]): WorkoutPlanVersion => ({ id, tenantId, memberId, programId: `prog_${memberId}`, versionNumber: 1, name: id, status, startsOn: "2026-11-01", authorId: "u_trainer", days: [] });
const workoutLog = (id: string, tenantId: string, memberId: string): WorkoutLog => ({
  id, tenantId, memberId, planVersionId: "pv", weekIndex: 0, dayIndex: 0, scheduledOn: "2026-11-02", status: "completed", entries: [], enteredBy: memberId, enteredByRole: "member", corrections: [], idempotencyKey: `idem-${id}`,
});
const credit = (id: string, tenantId: string, memberId: string): CreditLedgerEntry => ({ id, tenantId, memberId, kind: "purchase", credits: 5, createdBy: "u", createdAt: at, idempotencyKey: `idem-${id}` });
const booking = (id: string, tenantId: string, memberId: string): Booking => ({
  id, tenantId, memberId, branchId: tenantId === A ? "br_a" : "br_b", kind: "pt_session", trainerId: "u_trainer", startsAt: at, endsAt: "2026-11-17T07:30:00.000Z", status: "booked", createdBy: "u", createdAt: at, idempotencyKey: `idem-${id}`,
});
const review = (id: string, tenantId: string, memberId: string): TrainerReview => ({ id, tenantId, memberId, kind: "shared_review", authorId: "u_trainer", body: "Good week.", createdAt: at });
const exercise = (id: string, tenantId: string | null): Exercise => ({ id, tenantId, name: id, category: "strength", muscleGroups: [], equipment: [], instructions: "", substitutionIds: [], archived: false });
const audit = (id: string, tenantId: string): AuditEvent => ({ id, tenantId, actorId: "u", actorRole: "owner", at, action: "record.edit", entityType: "x", entityId: "y" });

export function fixtures(): Fixtures {
  return {
    tenants: [tenant(A), tenant(B)],
    users: [user("u_desk_a", A, "front_desk"), user("u_desk_b", B, "front_desk"), user("u_admin", null, "platform_admin"), user("u_mem_a1", A, "member", "mem_a1")],
    staffRoles: [staffRole("sr_a", A, "u_desk_a"), staffRole("sr_b", B, "u_desk_b")],
    members: [
      member("mem_a1", A, { name: "Asha Menon", phone: "9820011122" }),
      member("mem_a2", A, { name: "Priya Asha", phone: "9820033344" }),
      member("mem_a3", A, { name: "Archived Asha", archivedAt: at }),
      member("mem_a4", A, { name: "Other Branch Asha", homeBranchId: "br_a2" }),
      member("mem_b1", B, { name: "Asha Menon", phone: "9820011122", appInvite: { token: "inv_b1_secret", sentAt: at } }),
    ],
    consents: [consent("c_a1", A, "mem_a1"), consent("c_b1", B, "mem_b1")],
    branches: [branch("br_a", A), branch("br_a2", A), branch("br_b", B)],
    memberships: [membership("ms_a1", A, "mem_a1"), membership("ms_b1", B, "mem_b1")],
    invoices: [invoice("inv_a1", A, "mem_a1"), invoice("inv_b1", B, "mem_b1")],
    payments: [payment("pay_a1", A, "mem_a1", "inv_a1"), payment("pay_b1", B, "mem_b1", "inv_b1")],
    checkIns: [
      checkIn("ci_a1", A, "mem_a1", { at: "2026-11-17T06:30:00.000Z" }),
      checkIn("ci_a2", A, "mem_a1", { at: "2026-11-17T18:30:00.000Z", result: "override", recordedBy: "u_desk_a", overriddenBy: "u_desk_a", overrideReason: "ok" }),
      checkIn("ci_b1", B, "mem_b1"),
    ],
    emailLog: [email("em_a1", A, "inv_k1"), email("em_b1", B, "inv_k1")],
    gymPolicies: [policies("pol_a", A, 3), policies("pol_b", B, 9)],
    trainerAssignments: [assignment("ta_a1", A, "mem_a1"), assignment("ta_b1", B, "mem_b1")],
    workoutPlanVersions: [planVersion("pv_a1", A, "mem_a1", "published"), planVersion("pv_a2", A, "mem_a1", "draft"), planVersion("pv_b1", B, "mem_b1", "published")],
    workoutLogs: [workoutLog("wl_a1", A, "mem_a1"), workoutLog("wl_b1", B, "mem_b1")],
    creditLedger: [credit("cl_a1", A, "mem_a1"), credit("cl_b1", B, "mem_b1")],
    bookings: [booking("bk_a1", A, "mem_a1"), booking("bk_b1", B, "mem_b1")],
    trainerReviews: [review("tr_a1", A, "mem_a1"), review("tr_b1", B, "mem_b1")],
    exercises: [exercise("ex_a", A), exercise("ex_shared", null), exercise("ex_b", B)],
  };
}

const notif = (id: string, tenantId: string, recipientUserId: string, sourceKey: string, createdAt = at, readAt: string | null = null): Notification => ({
  id, tenantId, recipientUserId, kind: "booking_confirmed", title: `Session confirmed (${id})`, link: "/m/bookings", createdAt, readAt, sourceKey,
});

export function describeRepoContract(name: string, make: () => RepoHarness): void {
  describe(`repository contract: ${name}`, () => {
    let h: RepoHarness;
    let a: ReturnType<Repos["forGym"]>;
    beforeEach(async () => {
      h = make();
      await h.reset();
      await h.seed(fixtures());
      a = h.repos.forGym(A);
    });

    describe("one gym at a time", () => {
      it("returns this gym’s own rows by id", async () => {
        expect((await a.members.get("mem_a1"))?.name).toBe("Asha Menon");
        expect((await a.users.get("u_desk_a"))?.id).toBe("u_desk_a");
        expect((await a.branches.get("br_a"))?.id).toBe("br_a");
        expect((await a.checkIns.get("ci_a1"))?.id).toBe("ci_a1");
        expect((await a.emailLog.get("em_a1"))?.id).toBe("em_a1");
        expect((await a.gym.get())?.id).toBe(A);
        expect((await a.policies.get())?.graceDays).toBe(3);
      });

      it("treats another gym’s row exactly like a row that does not exist", async () => {
        expect(await a.members.get("mem_b1")).toBeUndefined();
        expect(await a.users.get("u_desk_b")).toBeUndefined();
        expect(await a.branches.get("br_b")).toBeUndefined();
        expect(await a.checkIns.get("ci_b1")).toBeUndefined();
        expect(await a.emailLog.get("em_b1")).toBeUndefined();
        expect(await a.members.getMany(["mem_a1", "mem_b1", "mem_nobody"])).toMatchObject([{ id: "mem_a1" }]);
        expect(await a.users.getMany(["u_desk_a", "u_desk_b", "u_admin"])).toMatchObject([{ id: "u_desk_a" }]);
        // Gym B’s policies are never shown to gym A, and a gym with no row gets nothing (callers fall back to the old defaults).
        expect((await h.repos.forGym(B).policies.get())?.graceDays).toBe(9);
        expect(await h.repos.forGym("gym_none").policies.get()).toBeUndefined();
      });

      it("answers what the member app reads about one member, and gives another gym’s member nothing", async () => {
        expect((await a.trainerAssignments.listForMember("mem_a1")).map((x) => x.id)).toEqual(["ta_a1"]);
        expect((await a.planVersions.listPublishedForMember("mem_a1")).map((x) => x.id)).toEqual(["pv_a1"]);
        expect((await a.workoutLogs.listForMember("mem_a1")).map((x) => x.id)).toEqual(["wl_a1"]);
        expect((await a.creditLedger.listForMember("mem_a1")).map((x) => x.id)).toEqual(["cl_a1"]);
        expect((await a.bookings.listForMember("mem_a1")).map((x) => x.id)).toEqual(["bk_a1"]);
        expect((await a.reviews.listForMember("mem_a1")).map((x) => x.id)).toEqual(["tr_a1"]);
        expect((await a.invoices.listForMember("mem_a1")).map((x) => x.id)).toEqual(["inv_a1"]);
        expect((await a.payments.listForMember("mem_a1")).map((x) => x.id)).toEqual(["pay_a1"]);
        // The same asks with gym B’s member id.
        expect(await a.trainerAssignments.listForMember("mem_b1")).toEqual([]);
        expect(await a.planVersions.listPublishedForMember("mem_b1")).toEqual([]);
        expect(await a.workoutLogs.listForMember("mem_b1")).toEqual([]);
        expect(await a.creditLedger.listForMember("mem_b1")).toEqual([]);
        expect(await a.bookings.listForMember("mem_b1")).toEqual([]);
        expect(await a.reviews.listForMember("mem_b1")).toEqual([]);
        expect(await a.invoices.listForMember("mem_b1")).toEqual([]);
        expect(await a.payments.listForMember("mem_b1")).toEqual([]);
      });

      it("shows a gym its own exercises and Ember’s shared library, in the order asked, and never another gym’s", async () => {
        const got = await a.exercises.getMany(["ex_shared", "ex_b", "ex_a", "ex_nobody"]);
        expect(got.map((e) => e?.id)).toEqual(["ex_shared", undefined, "ex_a", undefined]);
        expect((await h.repos.forGym(B).exercises.getMany(["ex_a", "ex_shared", "ex_b"])).map((e) => e?.id)).toEqual([undefined, "ex_shared", "ex_b"]);
      });

      it("never lists another gym’s rows", async () => {
        expect((await a.users.listByGym()).map((u) => u.id).sort()).toEqual(["u_desk_a", "u_mem_a1"]);
        expect((await a.staff.listByGym()).map((s) => s.id)).toEqual(["sr_a"]);
        expect((await a.branches.list()).map((b) => b.id).sort()).toEqual(["br_a", "br_a2"]);
        expect((await a.members.listActive(["br_a", "br_a2", "br_b"])).map((m) => m.id).sort()).toEqual(["mem_a1", "mem_a2", "mem_a4"]);
        expect((await a.emailLog.listByCampaign("inv_k1")).map((e) => e.id)).toEqual(["em_a1"]);
      });

      it("never returns another gym’s rows for a member id from that gym", async () => {
        expect(await a.memberships.listForMember("mem_b1")).toEqual([]);
        expect(await a.memberships.listForMembers(["mem_a1", "mem_b1"])).toMatchObject([{ id: "ms_a1" }]);
        expect(await a.invoices.listForMember("mem_b1")).toEqual([]);
        expect(await a.payments.listForMember("mem_b1")).toEqual([]);
        expect(await a.checkIns.listForMember("mem_b1")).toEqual([]);
        expect(await a.consents.listForMembers(["mem_a1", "mem_b1"])).toMatchObject([{ id: "c_a1" }]);
      });

      it("finds a pass token only inside the gym that issued it", async () => {
        expect((await a.members.findByQrToken("qr-mem_a1-token"))?.id).toBe("mem_a1");
        expect(await a.members.findByQrToken("qr-mem_b1-token")).toBeUndefined();
        expect((await h.repos.forGym(B).members.findByQrToken("qr-mem_b1-token"))?.id).toBe("mem_b1");
        expect(await a.members.findByQrToken("QR-MEM_A1-TOKEN")).toBeUndefined();
      });

      it("finds a staff member’s role only at the gym where they hold it", async () => {
        expect((await a.staff.byUser("u_desk_a"))?.id).toBe("sr_a");
        expect(await a.staff.byUser("u_desk_b")).toBeUndefined();
      });
    });

    describe("the desk’s search", () => {
      const search = (query: string, branchIds = ["br_a"], limit = 8) => a.members.search({ branchIds, query, limit }).then((r) => r.map((m) => m.id));
      it("matches names, puts names that start with the query first, and then sorts by name", async () => {
        expect(await search("asha")).toEqual(["mem_a1", "mem_a2"]);
      });
      it("leaves out archived members, other branches and other gyms", async () => {
        expect(await search("asha")).not.toContain("mem_a3");
        expect(await search("asha")).not.toContain("mem_a4");
        expect(await search("asha")).not.toContain("mem_b1");
        expect(await search("asha", ["br_a", "br_a2"])).toContain("mem_a4");
      });
      it("matches three or more phone digits, a pass code, and an exact member id", async () => {
        expect(await search("982 001")).toEqual(["mem_a1"]);
        expect(await search("98")).toEqual([]);
        expect(await search("mem_a2-token")).toEqual(["mem_a2"]);
        expect(await search("MEM_A2".toLowerCase())).toEqual(["mem_a2"]);
      });
      it("stops at the limit", async () => {
        expect(await search("asha", ["br_a", "br_a2"], 1)).toHaveLength(1);
      });
    });

    describe("check-ins in a range", () => {
      it("includes the start, leaves out the end, and stays at one branch and one gym", async () => {
        const day = await a.checkIns.listForBranchBetween("br_a", "2026-11-17T06:30:00.000Z", "2026-11-17T18:30:00.000Z");
        expect(day.map((c) => c.id)).toEqual(["ci_a1"]);
        expect((await a.checkIns.listForBranchBetween("br_a", "2026-11-17T00:00:00.000Z", "2026-11-18T00:00:00.000Z")).map((c) => c.id).sort()).toEqual(["ci_a1", "ci_a2"]);
        expect(await a.checkIns.listForBranchBetween("br_b", "2026-11-17T00:00:00.000Z", "2026-11-18T00:00:00.000Z")).toEqual([]);
      });
      it("compares instants, not text, when offsets differ", async () => {
        await a.checkIns.add(checkIn("ci_off", A, "mem_a1", { at: "2026-11-17T12:00:00+05:30" }));
        expect((await a.checkIns.listForBranchBetween("br_a", "2026-11-17T06:30:00.000Z", "2026-11-17T06:31:00.000Z")).map((c) => c.id).sort()).toEqual(["ci_a1", "ci_off"]);
      });
      it("counts one person’s overrides in a range", async () => {
        expect(await a.checkIns.countOverridesBy("u_desk_a", "2026-11-17T00:00:00.000Z", "2026-11-18T00:00:00.000Z")).toBe(1);
        expect(await a.checkIns.countOverridesBy("u_desk_a", "2026-11-18T00:00:00.000Z", "2026-11-19T00:00:00.000Z")).toBe(0);
        expect(await a.checkIns.countOverridesBy("u_desk_b", "2026-11-17T00:00:00.000Z", "2026-11-18T00:00:00.000Z")).toBe(0);
      });
    });

    describe("writes", () => {
      it("add and update work on this gym’s rows", async () => {
        await a.checkIns.add(checkIn("ci_new", A, "mem_a1"));
        expect((await a.checkIns.get("ci_new"))?.id).toBe("ci_new");
        await a.members.update("mem_a1", { name: "Asha M" });
        expect((await a.members.get("mem_a1"))?.name).toBe("Asha M");
        await a.memberships.update("ms_a1", { visitsRemaining: 3 });
        expect((await a.memberships.listForMember("mem_a1"))[0]?.visitsRemaining).toBe(3);
        await a.emailLog.add(email("em_new", A, "inv_k2"));
        await a.users.add(user("u_new", A, "member", "mem_a2"));
        expect((await a.users.get("u_new"))?.id).toBe("u_new");
      });

      it("refuse a row that carries another gym’s id", async () => {
        await expect(a.checkIns.add(checkIn("ci_x", B, "mem_b1"))).rejects.toBeInstanceOf(TenantMismatchError);
        await expect(a.emailLog.add(email("em_x", B, "c"))).rejects.toBeInstanceOf(TenantMismatchError);
        await expect(a.users.add(user("u_x", B, "member"))).rejects.toBeInstanceOf(TenantMismatchError);
        await expect(a.audit.append(audit("ae_x", B))).rejects.toBeInstanceOf(TenantMismatchError);
        expect(await h.repos.forGym(B).checkIns.get("ci_x")).toBeUndefined();
      });

      it("refuse to change another gym’s row, and leave it as it was", async () => {
        await expect(a.members.update("mem_b1", { name: "Hacked" })).rejects.toBeInstanceOf(TenantMismatchError);
        await expect(a.memberships.update("ms_b1", { visitsRemaining: 0 })).rejects.toBeInstanceOf(TenantMismatchError);
        expect((await h.repos.forGym(B).members.get("mem_b1"))?.name).toBe("Asha Menon");
        expect((await h.repos.forGym(B).memberships.listForMember("mem_b1"))[0]?.visitsRemaining).toBeNull();
      });
    });

    describe("the few reads that are not tied to a gym", () => {
      it("find a login before its gym is known, platform administrators included", async () => {
        expect((await h.repos.global.users.get("u_desk_b"))?.tenantId).toBe(B);
        expect((await h.repos.global.users.get("u_admin"))?.tenantId).toBeNull();
        expect(await h.repos.global.users.get("u_nobody")).toBeUndefined();
      });
      it("find an invitation by its token in whichever gym sent it, and nothing else", async () => {
        expect((await h.repos.global.members.findByInviteToken("inv_b1_secret"))?.id).toBe("mem_b1");
        expect(await h.repos.global.members.findByInviteToken("inv_b1")).toBeUndefined();
        expect(await h.repos.global.members.findByInviteToken("")).toBeUndefined();
      });
    });

    describe("notifications", () => {
      it("lists newest first with paging, counts unread, marks one or all read, and is idempotent on sourceKey per gym", async () => {
        const b = h.repos.forGym(B);
        const n1 = await a.notifications.add(notif("n_1", A, "u_mem_a", "k1", "2026-11-17T06:00:00.000Z"));
        const n2 = await a.notifications.add(notif("n_2", A, "u_mem_a", "k2", "2026-11-17T07:00:00.000Z"));
        const n3 = await a.notifications.add(notif("n_3", A, "u_mem_a", "k3", "2026-11-17T08:00:00.000Z"));
        // Duplicate sourceKey in the same gym returns the existing row without creating a second one.
        const dup = await a.notifications.add(notif("n_dup", A, "u_mem_a", "k2", "2026-11-17T09:00:00.000Z"));
        expect(dup.id).toBe(n2.id);
        // Same sourceKey in another gym is allowed and stays isolated.
        await b.notifications.add(notif("n_b1", B, "u_mem_a", "k2", "2026-11-17T09:30:00.000Z"));

        expect(await a.notifications.unreadCount("u_mem_a")).toBe(3);
        const page1 = await a.notifications.listForUser("u_mem_a", { limit: 2, offset: 0 });
        const page2 = await a.notifications.listForUser("u_mem_a", { limit: 2, offset: 2 });
        expect(page1.map((x) => x.id)).toEqual([n3.id, n2.id]);
        expect(page2.map((x) => x.id)).toEqual([n1.id]);

        await a.notifications.markRead("u_mem_a", n3.id);
        expect(await a.notifications.unreadCount("u_mem_a")).toBe(2);
        // User B in the same gym cannot mark user A's notification read.
        await a.notifications.markRead("u_mem_other", n2.id);
        expect(await a.notifications.unreadCount("u_mem_a")).toBe(2);
        // Marking a gym A notification from gym B does nothing.
        await b.notifications.markRead("u_mem_a", n2.id);
        expect(await a.notifications.unreadCount("u_mem_a")).toBe(2);

        await a.notifications.markAllRead("u_mem_a");
        expect(await a.notifications.unreadCount("u_mem_a")).toBe(0);
        // Gym B's notification is still unread.
        expect(await b.notifications.unreadCount("u_mem_a")).toBe(1);

        await expect(a.notifications.add(notif("n_cross", B, "u_mem_a", "k_cross"))).rejects.toBeInstanceOf(TenantMismatchError);
      });
    });

    describe("communications", () => {
      it("lists and updates email/whatsapp logs, saves gym templates, and reads audit events per gym", async () => {
        const b = h.repos.forGym(B);
        await a.emailLog.add({
          id: "em_wa_1", tenantId: A, memberId: "mem_a1", template: "payment_reminder", to: "9820012345",
          subject: "WhatsApp", body: "Hi Asha", status: "opened", channel: "whatsapp", detail: "WhatsApp opened by Staff", sentAt: at,
        });
        const listA = await a.emailLog.listByGym();
        expect(listA.some((e) => e.id === "em_wa_1" && e.channel === "whatsapp" && e.status === "opened")).toBe(true);
        expect((await b.emailLog.listByGym()).some((e) => e.id === "em_wa_1")).toBe(false);

        await a.emailLog.put({
          id: "em_wa_1", tenantId: A, memberId: "mem_a1", template: "payment_reminder", to: "9820012345",
          subject: "WhatsApp", body: "Updated", status: "sent", channel: "email", sentAt: at,
        });
        expect((await a.emailLog.get("em_wa_1"))?.body).toBe("Updated");

        const gymA = (await a.gym.get())!;
        await a.gym.save({ ...gymA, emailTemplates: { payment_reminder: { subject: "Custom", body: "Body" } } });
        expect((await a.gym.get())?.emailTemplates?.payment_reminder?.subject).toBe("Custom");
        const gymB = (await b.gym.get())!;
        await expect(a.gym.save(gymB)).rejects.toBeInstanceOf(TenantMismatchError);

        await a.audit.append(audit("ae_comm_1", A));
        expect((await a.audit.get("ae_comm_1"))?.id).toBe("ae_comm_1");
        expect(await b.audit.get("ae_comm_1")).toBeUndefined();
      });
    });

    describe("transactions", () => {
      it("commit the rows and their audit event together, and give back the result", async () => {
        const out = await h.repos.transaction(A, async (tx) => {
          await tx.checkIns.add(checkIn("ci_tx", A, "mem_a1"));
          await tx.memberships.update("ms_a1", { visitsRemaining: 5 });
          await tx.audit.append(audit("ae_tx", A));
          return "done";
        });
        expect(out).toBe("done");
        expect((await a.checkIns.get("ci_tx"))?.id).toBe("ci_tx");
        expect(await h.auditCount(A)).toBe(1);
      });

      it("undo every row and the audit event when something fails", async () => {
        await expect(
          h.repos.transaction(A, async (tx) => {
            await tx.checkIns.add(checkIn("ci_fail", A, "mem_a1"));
            await tx.memberships.update("ms_a1", { visitsRemaining: 9 });
            await tx.audit.append(audit("ae_fail", A));
            throw new Error("boom");
          }),
        ).rejects.toThrow("boom");
        expect(await a.checkIns.get("ci_fail")).toBeUndefined();
        expect((await a.memberships.listForMember("mem_a1"))[0]?.visitsRemaining).toBeNull();
        expect(await h.auditCount(A)).toBe(0);
      });

      it("let every read and then a write happen inside one transaction", async () => {
        await h.repos.transaction(A, async (tx) => {
          await tx.gym.get();
          await tx.users.get("u_desk_a");
          await tx.users.getMany(["u_desk_a"]);
          await tx.users.listByGym();
          await tx.staff.byUser("u_desk_a");
          await tx.staff.listByGym();
          await tx.members.get("mem_a1");
          await tx.members.getMany(["mem_a1"]);
          await tx.members.findByQrToken("qr-mem_a1-token");
          await tx.members.listActive(["br_a"]);
          await tx.members.search({ branchIds: ["br_a"], query: "asha", limit: 3 });
          await tx.consents.listForMembers(["mem_a1"]);
          await tx.branches.get("br_a");
          await tx.branches.list();
          await tx.memberships.listForMember("mem_a1");
          await tx.memberships.listForMembers(["mem_a1"]);
          await tx.invoices.listForMember("mem_a1");
          await tx.payments.listForMember("mem_a1");
          await tx.checkIns.get("ci_a1");
          await tx.checkIns.listForMember("mem_a1");
          await tx.checkIns.listForBranchBetween("br_a", "2026-11-17T00:00:00.000Z", "2026-11-18T00:00:00.000Z");
          await tx.checkIns.countOverridesBy("u_desk_a", "2026-11-17T00:00:00.000Z", "2026-11-18T00:00:00.000Z");
          await tx.emailLog.get("em_a1");
          await tx.emailLog.listByCampaign("inv_k1");
          await tx.checkIns.add(checkIn("ci_after_reads", A, "mem_a1"));
          await tx.audit.append(audit("ae_after_reads", A));
        });
        expect((await a.checkIns.get("ci_after_reads"))?.id).toBe("ci_after_reads");
      });

      it("are bound to their gym too", async () => {
        await h.repos.transaction(A, async (tx) => {
          expect(tx.tenantId).toBe(A);
          expect(await tx.members.get("mem_b1")).toBeUndefined();
          await expect(tx.checkIns.add(checkIn("ci_cross", B, "mem_b1"))).rejects.toBeInstanceOf(TenantMismatchError);
        });
      });
    });
  });
}
