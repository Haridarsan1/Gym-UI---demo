import { ALL_BRANCHES, BRANCH, DEMO_ACCOUNTS as ALL_ACCOUNTS, TENANT_ID } from "@/app/demoAccounts";

/** The people of this gym and of Ember itself: the second demo gym’s people are `seedLotus.ts`’s. */
const DEMO_ACCOUNTS = ALL_ACCOUNTS.filter((a) => a.tenantId === TENANT_ID || a.tenantId === null);
import { addDays, istDateTime, todayIST, weekStart } from "@/domain/dates";
import type {
  AuditEvent, Booking, Branch, CheckIn, Consent, CreditLedgerEntry, GatewayEvent, GatewaySettlement, GymClass, GymPolicies, Invoice, Member, Membership, MembershipPlan, Notification, NumberSeries, Payment, Refund, SaasPlan, StaffRole, Tenant, TrainerAssignment, RefundRequest, TrainerAvailability, TrainerLeave, TrainerShift, User,
} from "@/domain/types";
import { rng } from "@/demo/rng";
import { financialYear, formatNumber, seriesKey } from "@/domain/numbering";
import { invoiceTotals, placeOfSupplyFor } from "@/domain/billing";
import { formatDate, formatRupees } from "@/lib/when";
import { hash } from "@/demo/seedPlans";
import { PERSONAS } from "@/demo/personas";
import { TRAINER_POLICY_DEFAULTS } from "@/domain/trainerToday";
import { buildFinanceSeed } from "@/demo/seedFinance";
import { buildRoster } from "@/demo/seedTrainer";
import { buildMemberData } from "@/demo/seedMember";
import { PULSE_LOGO_URL } from "@/demo/pulseLogo";
import { addRenewalHistory, addTrainingClients, buildSales } from "@/demo/seedBusiness";

export { SEED_VERSION } from "@/demo/version";

export interface SeedData {
  tenants: Tenant[];
  saasPlans: SaasPlan[];
  branches: Branch[];
  users: User[];
  staffRoles: StaffRole[];
  members: Member[];
  trainerAssignments: TrainerAssignment[];
  membershipPlans: MembershipPlan[];
  memberships: Membership[];
  invoices: Invoice[];
  payments: Payment[];
  refunds: Refund[];
  creditLedger: CreditLedgerEntry[];
  classes: GymClass[];
  bookings: Booking[];
  checkIns: CheckIn[];
  consents: Consent[];
  auditEvents: AuditEvent[];
  trainerAvailability: TrainerAvailability[];
  trainerShifts: TrainerShift[];
  refundRequests: RefundRequest[];
  gatewayEvents: GatewayEvent[];
  gatewaySettlements: GatewaySettlement[];
  numberSeries: NumberSeries[];
  trainerLeave: TrainerLeave[];
  gymPolicies: GymPolicies[];
  notifications: Notification[];
}

const FIRST = ["Aarav", "Aditi", "Aisha", "Akash", "Ananya", "Anil", "Anjali", "Arnav", "Bhavna", "Chirag", "Deepak", "Diya", "Farhan", "Gauri", "Harsh", "Ishaan", "Isha", "Jaya", "Karthik", "Kiran", "Lakshmi", "Manish", "Meghna", "Mohit", "Nikhil", "Nisha", "Omkar", "Pallavi", "Pranav", "Rachna", "Rajat", "Riya", "Rohan", "Sahil", "Sakshi", "Shreya", "Siddharth", "Tanvi", "Uday", "Varun", "Vidya", "Yash", "Zoya"];
const LAST = ["Agarwal", "Banerjee", "Bhatt", "Chopra", "Deshmukh", "Fernandes", "Gupta", "Iyer", "Jain", "Kapoor", "Khan", "Kulkarni", "Malhotra", "Menon", "Nair", "Pillai", "Reddy", "Saxena", "Shah", "Shetty", "Sinha", "Thakur", "Verma", "Wagh"];
const FREEZE_REASONS = ["Travel", "Injury recovery", "Exam season", "Work trip"];
const CANCEL_REASONS = ["Moving to another city", "Joined a gym closer to home", "Cost", "Health reasons"];

type Status = Membership["status"];

/**
 * Builds the demo gym: Pulse Fitness with three branches, six trainers, desk and finance staff, a plan catalogue and
 * 150 members across every membership state. Later milestones add invoices, bookings, workouts and so on.
 */
export function generateSeed(now: Date = new Date(), seed = 20261117): SeedData {
  const r = rng(seed);
  const today = todayIST(now);
  const createdAt = (date: string) => `${date}T04:30:00.000Z`;

  const saasPlans: SaasPlan[] = [
    { id: "sp_starter", name: "Starter", monthlyPaise: 249_900, limits: { branches: 1, staff: 5, activeMembers: 75 }, features: ["memberships", "invoices", "qr_checkin", "workouts"] },
    { id: "sp_growth", name: "Growth", monthlyPaise: 449_900, limits: { branches: 3, staff: 20, activeMembers: 250 }, features: ["memberships", "invoices", "qr_checkin", "workouts", "pt_credits", "reports"] },
    { id: "sp_pro", name: "Pro", monthlyPaise: 799_900, limits: { branches: null, staff: 60, activeMembers: 500 }, features: ["memberships", "invoices", "qr_checkin", "workouts", "pt_credits", "reports", "analytics", "branch_permissions"] },
    { id: "sp_enterprise", name: "Enterprise", monthlyPaise: null, limits: { branches: null, staff: null, activeMembers: null }, features: ["everything"] },
  ];

  const tenants: Tenant[] = [
    {
      id: TENANT_ID, name: "Pulse Fitness", slug: "pulse-fitness", gstin: "27AABCP1234F1Z5", legalName: "Pulse Fitness Private Limited", logoUrl: PULSE_LOGO_URL, address: "Ground floor, Veera Desai Road, Andheri West, Mumbai 400053, Maharashtra", currency: "INR", timeZone: "Asia/Kolkata",
      subscription: { state: "paid", saasPlanId: "sp_growth", renewsOn: addDays(today, 19) },
      createdAt: createdAt(addDays(today, -2)),
    },
  ];

  const week = [1, 2, 3, 4, 5].map((weekday) => ({ weekday, open: "05:30", close: "22:30" }));
  const hours = [...week, { weekday: 6, open: "06:00", close: "20:00" }, { weekday: 0, open: "07:00", close: "13:00" }];
  const branches: Branch[] = [
    { id: BRANCH.andheri, tenantId: TENANT_ID, invoicePrefix: "PFAND", name: "Andheri", city: "Mumbai", address: "Veera Desai Road, Andheri West", stateCode: "27", hours, rooms: [{ id: "rm_andheri_a", name: "Studio A", capacity: 20 }, { id: "rm_andheri_b", name: "Studio B", capacity: 15 }], active: true },
    { id: BRANCH.bandra, tenantId: TENANT_ID, invoicePrefix: "PFBAN", name: "Bandra", city: "Mumbai", address: "Hill Road, Bandra West", stateCode: "27", hours, rooms: [{ id: "rm_bandra_a", name: "Studio A", capacity: 18 }], active: true },
    { id: BRANCH.powai, tenantId: TENANT_ID, invoicePrefix: "PFPOW", name: "Powai", city: "Mumbai", address: "Hiranandani Gardens, Powai", stateCode: "27", hours, rooms: [{ id: "rm_powai_a", name: "Studio A", capacity: 25 }, { id: "rm_powai_b", name: "Cycle room", capacity: 12 }], active: true },
  ];

  const policies: GymPolicies = {
    id: `pol_${TENANT_ID}`, tenantId: TENANT_ID, cancellationCutoffHours: 12, lateCancelConsumesCredit: true, noShowConsumesCredit: true,
    streakThresholdPercent: 75, bookingHorizonDays: 14, sessionMinutes: 60, membersMayChooseTrainer: false, partialPaymentsEnabled: false, freezeMinDays: 7, freezeMaxDays: 30, maxFreezesPerMembership: 2, repeatScanWindowMinutes: 10, graceDays: 0, reminderGapDays: 3, cancellationFeePaise: 50_000, ...TRAINER_POLICY_DEFAULTS,
  };

  // Trainers take sessions 6 to 11 am and 5 to 9 pm. With two branches they alternate: first on Mon, Wed, Fri, second on Tue, Thu, Sat.
  const availability: TrainerAvailability[] = [];
  for (const t of DEMO_ACCOUNTS.filter((a) => a.role === "trainer")) {
    for (let weekday = 1; weekday <= 6; weekday++) {
      const branchId = t.branchIds.length > 1 && weekday % 2 === 0 ? t.branchIds[1]! : t.branchIds[0]!;
      for (const [start, end] of [["06:00", "11:00"], ["17:00", "21:00"]] as const) {
        availability.push({ id: `av_${t.userId}_${weekday}_${start.slice(0, 2)}`, tenantId: TENANT_ID, trainerId: t.userId, branchId, weekday, start, end });
      }
    }
  }

  // Meera covers a Sunday at Andheri; Farah is away for three days in December; Meera has a year-end break (beyond the booking window).
  const shifts: TrainerShift[] = [
    { id: "sh_meera_sunday", tenantId: TENANT_ID, trainerId: "u_trainer_meera", branchId: BRANCH.andheri, date: addDays(weekStart(today), 6), start: "08:00", end: "12:00", note: "Sunday cover", createdAt: createdAt(addDays(today, -10)) },
  ];
  const leave: TrainerLeave[] = [
    { id: "lv_farah_dec", tenantId: TENANT_ID, trainerId: "u_trainer_farah", from: addDays(today, 20), to: addDays(today, 22), reason: "Family event", createdBy: "u_trainer_farah", createdAt: createdAt(addDays(today, -12)) },
    { id: "lv_meera_yearend", tenantId: TENANT_ID, trainerId: "u_trainer_meera", from: addDays(today, 40), to: addDays(today, 44), reason: "Year-end break", createdBy: "u_trainer_meera", createdAt: createdAt(addDays(today, -5)) },
  ];

  const users: User[] = DEMO_ACCOUNTS.map((a) => ({
    id: a.userId, tenantId: a.tenantId, name: a.name, email: a.email, phone: a.phone, role: a.role, status: "active", mfaEnabled: a.role === "owner" || a.role === "platform_admin", memberId: a.memberId, createdAt: createdAt(addDays(today, -60)),
  }));

  const staffRoles: StaffRole[] = DEMO_ACCOUNTS.flatMap((a) =>
    a.tenantId && a.role !== "member" && a.role !== "platform_admin" && a.limits
      ? [{ id: `sr_${a.userId}`, tenantId: TENANT_ID, userId: a.userId, role: a.role, branchIds: a.branchIds, limits: a.limits } satisfies StaffRole]
      : [],
  );

  const terms = (p: MembershipPlan): Membership["terms"] => ({
    name: p.name, kind: p.kind, pricePaise: p.pricePaise, taxRateBp: p.taxRateBp, durationDays: p.durationDays, visits: p.visits, branchIds: p.branchIds, classEntitlements: p.classEntitlements, ptCredits: p.ptCredits, graceDays: p.graceDays,
  });
  const plan = (id: string, name: string, kind: MembershipPlan["kind"], pricePaise: number, extra: Partial<MembershipPlan>): MembershipPlan => ({
    id, tenantId: TENANT_ID, name, kind, pricePaise, taxRateBp: 1800, branchIds: ALL_BRANCHES, effectiveFrom: "2026-01-01", active: true, ...extra,
  });
  const membershipPlans: MembershipPlan[] = [
    plan("pl_trial", "3-day trial", "trial", 0, { durationDays: 3 }),
    plan("pl_monthly", "Monthly", "time", 250_000, { durationDays: 30 }),
    plan("pl_monthly_plus", "Monthly Plus", "time", 350_000, { durationDays: 30, ptCredits: 2, classEntitlements: 8 }),
    plan("pl_quarterly", "Quarterly", "time", 650_000, { durationDays: 90 }),
    plan("pl_half", "Half-yearly", "time", 1_100_000, { durationDays: 180 }),
    plan("pl_annual", "Annual", "time", 1_900_000, { durationDays: 365, graceDays: 7 }),
    plan("pl_annual_pt", "Annual with training", "time", 2_800_000, { durationDays: 365, ptCredits: 8, classEntitlements: 24, graceDays: 7 }),
    plan("pl_visit10", "10-visit pass", "visit", 300_000, { visits: 10, durationDays: 60 }),
    plan("pl_visit20", "20-visit pass", "visit", 520_000, { visits: 20, durationDays: 90, branchIds: [BRANCH.andheri, BRANCH.powai] }),
  ];
  const planById = new Map(membershipPlans.map((p) => [p.id, p]));
  const planWeights: Array<readonly [string, number]> = [["pl_monthly", 25], ["pl_monthly_plus", 15], ["pl_quarterly", 20], ["pl_half", 8], ["pl_annual", 15], ["pl_annual_pt", 5], ["pl_visit10", 8], ["pl_visit20", 4]];

  /** How many members are in each membership state (150 in all). */
  const statuses: Status[] = r.shuffle([
    ...Array<Status>(100).fill("active"), ...Array<Status>(9).fill("frozen"), ...Array<Status>(21).fill("expired"),
    ...Array<Status>(8).fill("canceled"), ...Array<Status>(6).fill("scheduled"), ...Array<Status>(6).fill("pending"),
  ]);
  // The first four members are the sample people with logins. Swapping keeps the counts of each state the same.
  PERSONAS.forEach((persona, k) => {
    const at = statuses.findIndex((st, j) => j >= PERSONAS.length && st === persona.status);
    [statuses[k], statuses[at]] = [statuses[at]!, statuses[k]!];
  });

  // The shared-number family (a parent and a teenager) are two ordinary generated members made active, so there are no more rich personas.
  const FAMILY = DEMO_ACCOUNTS.filter((a) => a.memberId && !PERSONAS.some((p) => p.memberId === a.memberId));
  FAMILY.forEach((a) => {
    const k = Number(a.memberId!.slice(4));
    if (statuses[k] === "active") return;
    const at = statuses.findIndex((st, j) => j >= PERSONAS.length && st === "active" && !FAMILY.some((f) => Number(f.memberId!.slice(4)) === j));
    [statuses[k], statuses[at]] = [statuses[at]!, statuses[k]!];
  });

  const trainerAccounts = DEMO_ACCOUNTS.filter((a) => a.role === "trainer");
  const trainersAt = (branchId: string) => trainerAccounts.filter((t) => t.branchIds.includes(branchId));
  const deskFor = (branchId: string) => DEMO_ACCOUNTS.find((a) => a.role === "front_desk" && a.branchIds.includes(branchId))?.userId ?? "u_owner";

  let members: Member[] = [];
  let memberships: Membership[] = [];
  let trainerAssignments: TrainerAssignment[] = [];
  const consents: Consent[] = [];
  const creditLedger: CreditLedgerEntry[] = [];
  const usedNames = new Set<string>(PERSONAS.map((p) => p.name));

  for (let i = 0; i < 150; i++) {
    const persona = PERSONAS[i];
    const family = FAMILY.find((a) => a.memberId === `mem_${String(i).padStart(3, "0")}`);
    const status = statuses[i]!;
    // The family members draw exactly what any generated member draws and then take their own values, so every other member is unchanged.
    const drawnBranch = persona ? undefined : r.weighted([[BRANCH.andheri, 55], [BRANCH.bandra, 50], [BRANCH.powai, 45]]);
    const branchId = persona?.branchId ?? family?.branchIds[0] ?? drawnBranch!;
    let name = persona?.name ?? "";
    if (!persona) {
      do name = `${r.pick(FIRST)} ${r.pick(LAST)}`;
      while (usedNames.has(name));
      usedNames.add(name);
      if (family) name = family.name;
    }

    let planId = persona?.planId ?? r.weighted(planWeights);
    if (planId === "pl_visit20" && branchId === BRANCH.bandra) planId = "pl_visit10";
    if (status === "active" && !persona && r.next() < 0.03) planId = "pl_trial";
    const p = planById.get(planId)!;
    const duration = p.durationDays ?? 30;

    let startsOn: string;
    let endsOn: string;
    const extra: Partial<Membership> = {};
    switch (status) {
      case "active":
      case "frozen": {
        const elapsed = persona?.elapsed ?? r.int(1, Math.max(1, duration - 6));
        startsOn = addDays(today, -elapsed);
        endsOn = addDays(startsOn, duration);
        if (status === "frozen") extra.freezes = persona ? [{ from: addDays(today, -5), to: addDays(today, 12), reason: "Travel" }] : [{ from: addDays(today, -r.int(1, 8)), to: addDays(today, r.int(4, 20)), reason: r.pick(FREEZE_REASONS) }];
        break;
      }
      case "expired":
        endsOn = addDays(today, -r.int(1, 60));
        startsOn = addDays(endsOn, -duration);
        break;
      case "canceled":
        startsOn = addDays(today, -r.int(10, Math.max(11, duration - 2)));
        endsOn = addDays(startsOn, duration);
        extra.canceledEffectiveOn = addDays(today, -r.int(1, 8));
        extra.cancelReason = r.pick(CANCEL_REASONS);
        break;
      case "scheduled":
        startsOn = addDays(today, r.int(2, 20));
        endsOn = addDays(startsOn, duration);
        break;
      case "pending":
        startsOn = today;
        endsOn = addDays(today, duration);
        break;
    }

    const visits = p.visits ?? 10;
    const visitsRemaining =
      p.kind !== "visit" ? null : status === "active" || status === "frozen" ? (persona?.visitsRemaining ?? Math.max(0, visits - r.int(0, visits - 1))) : status === "expired" ? r.int(0, 3) : visits;

    const memberId = persona?.memberId ?? `mem_${String(i).padStart(3, "0")}`;
    const membershipId = `ms_${memberId}`;
    let earliest = startsOn;

    // Some members renewed: earlier, finished memberships sit behind the current one, each renewing the one before.
    const priors = persona ? persona.priors : (status === "active" || status === "frozen") && r.next() < 0.2 ? 1 : 0;
    let renews = startsOn;
    let renewedBy: Partial<Membership> = extra;
    for (let k = 1; k <= priors; k++) {
      const priorEnd = addDays(renews, -1);
      const priorStart = addDays(priorEnd, -duration);
      const priorId = `${membershipId}_prior${k > 1 ? k : ""}`;
      renewedBy.renewsMembershipId = priorId;
      const prior: Membership = {
        id: priorId, tenantId: TENANT_ID, memberId, planId, terms: terms(p), status: "expired", startsOn: priorStart, endsOn: priorEnd,
        visitsRemaining: p.kind === "visit" ? 0 : null, freezes: [], autoRenew: false, createdAt: createdAt(priorStart),
      };
      memberships.push(prior);
      renewedBy = prior;
      renews = priorStart;
      earliest = priorStart;
    }

    memberships.push({
      id: membershipId, tenantId: TENANT_ID, memberId, planId, terms: terms(p), status, startsOn, endsOn, visitsRemaining, freezes: [], autoRenew: !persona && status === "active" && r.next() < 0.25,
      createdAt: status === "scheduled" ? createdAt(addDays(today, -r.int(1, 5))) : createdAt(startsOn), ...extra,
    });

    const joinedOn = addDays(earliest, -r.int(0, 3));
    const drawnPhone = persona ? undefined : String(9_100_000_000 + i * 3719 + r.int(0, 3000));
    const drawnEmail = persona ? persona.email : r.next() < 0.7 ? `${name.toLowerCase().replace(/\s+/g, ".")}@example.in` : undefined;
    members.push({
      id: memberId, tenantId: TENANT_ID, userId: persona?.userId ?? family?.userId, name,
      phone: persona?.phone ?? family?.phone ?? drawnPhone!,
      email: family ? family.email : drawnEmail,
      dateOfBirth: ((): string => { const d = `${r.int(1975, 2005)}-${String(r.int(1, 12)).padStart(2, "0")}-${String(r.int(1, 28)).padStart(2, "0")}`; return family?.userId === "u_member_aarav" ? "2010-03-14" : family ? "1982-09-02" : d; })(),
      gender: r.pick(["female", "male", "male", "female", "undisclosed"] as const), homeBranchId: branchId, joinedOn, qrToken: `qr-${memberId}-${r.int(100000, 999999)}`,
      leadSource: r.pick(["Walk-in", "Instagram", "Referral", "Google", "Society tie-up"]),
    });

    // Training credits come with some plans.
    if (p.ptCredits && !persona && (status === "active" || status === "frozen")) {
      creditLedger.push({
        id: `cr_${memberId}`, tenantId: TENANT_ID, memberId, membershipId, kind: "purchase", credits: p.ptCredits, expiresOn: endsOn, createdBy: deskFor(branchId), createdAt: createdAt(startsOn), idempotencyKey: `seed-credit-${memberId}`,
      });
    }

    // Trainers: about seven in ten members have one. Arjun trains with Coach Meera.
    const candidates = trainersAt(branchId);
    if (persona ? !!persona.trainerId : candidates.length > 0 && status !== "pending" && r.next() < 0.7) {
      const trainer = persona ? trainerAccounts.find((t) => t.userId === persona.trainerId)! : r.pick(candidates);
      const reassigned = !persona && candidates.length > 1 && (status === "active" || status === "frozen") && r.next() < 0.06;
      if (reassigned) {
        const previous = r.pick(candidates.filter((t) => t.userId !== trainer.userId));
        const switchedOn = addDays(today, -r.int(10, 40));
        trainerAssignments.push(
          { id: `ta_${memberId}_1`, tenantId: TENANT_ID, memberId, trainerId: previous.userId, effectiveFrom: joinedOn, effectiveTo: addDays(switchedOn, -1), assignedBy: deskFor(branchId) },
          { id: `ta_${memberId}_2`, tenantId: TENANT_ID, memberId, trainerId: trainer.userId, effectiveFrom: switchedOn, assignedBy: "u_owner", reason: "Trainer changed at the member’s request" },
        );
      } else {
        trainerAssignments.push({ id: `ta_${memberId}_1`, tenantId: TENANT_ID, memberId, trainerId: trainer.userId, effectiveFrom: joinedOn, assignedBy: deskFor(branchId) });
      }
    }

    // Consent: everyone agrees to data processing. The rest are optional.
    const grant = (scope: Consent["scope"], chance: number) => {
      if (persona || chance >= 1 || r.next() < chance)
        consents.push({ id: `cn_${memberId}_${scope}`, tenantId: TENANT_ID, memberId, scope, grantedAt: createdAt(joinedOn), noticeVersion: "2026-01", recordedBy: deskFor(branchId) });
    };
    grant("data_processing", 1);
    grant("assessments", 0.6);
    grant("photos", 0.4);
    grant("marketing", 0.5);
  }

  // A busy gym (M4): members who came back, trainers with a full book of clients, and the sale behind each membership.
  ({ members, memberships } = addRenewalHistory({ today, members, memberships }));
  trainerAssignments = addTrainingClients({ members, memberships, trainerAssignments, deskFor });

  // Training, billing and activity for the sample members. Everyone else gets this in the milestone that first shows it.
  const memberData = buildMemberData({ today, r, branches, members, memberships, membershipPlans, deskFor });

  // Dues for the desk and finance to work on (M3): some members with a renewal invoice unpaid for a while, a part payment, and a few declined online payments.
  // Chosen by a hash of the member id, so they are the same every time and every other record is untouched.
  {
    const current = new Map(memberships.filter((m) => m.status === "active").map((m) => [m.memberId, m]));
    const stateOf = new Map(branches.map((b) => [b.id, b.stateCode]));
    const owing = members.filter((m) => !PERSONAS.some((p) => p.memberId === m.id) && current.has(m.id) && hash(`${m.id}dues`) % 9 === 0).slice(0, 12);
    owing.forEach((m, k) => {
      const ms = current.get(m.id)!;
      const issuedOn = addDays(today, -(3 + ((hash(m.id) % 18))));
      const lines = [{ description: `${ms.terms.name} renewal`, quantity: 1, unitPaise: ms.terms.pricePaise, taxRateBp: ms.terms.taxRateBp }];
      const totals = invoiceTotals(lines);
      const id = `inv_due_${m.id}`;
      const part = k % 4 === 1;
      memberData.invoices.push({ id, tenantId: TENANT_ID, number: "", memberId: m.id, branchId: m.homeBranchId, placeOfSupply: placeOfSupplyFor(stateOf.get(m.homeBranchId)!), issuedOn, dueOn: addDays(issuedOn, 7), lines, ...totals, status: part ? "partially_paid" : "open", purpose: { kind: "renewal", planId: ms.planId }, createdAt: createdAt(issuedOn) });
      if (part) memberData.payments.push({ id: `pay_due_${m.id}`, tenantId: TENANT_ID, invoiceId: id, memberId: m.id, branchId: m.homeBranchId, method: "cash", amountPaise: Math.round(totals.totalPaise * 0.4), status: "succeeded", receivedAt: createdAt(addDays(issuedOn, 2)), receivedBy: deskFor(m.homeBranchId), receiptNumber: `RCP-2026-${String(9000 + k).padStart(4, "0")}`, idempotencyKey: `seed-due-${m.id}`, reconciliation: { status: "unmatched" } });
      if (k % 5 === 2) memberData.payments.push({ id: `pay_fail_${m.id}`, tenantId: TENANT_ID, invoiceId: id, memberId: m.id, branchId: m.homeBranchId, method: "upi", amountPaise: totals.totalPaise, status: "failed", receivedAt: createdAt(addDays(today, -2)), failureReason: "The payment didn’t go through, and no money was taken.", idempotencyKey: `seed-fail-${m.id}`, reconciliation: { status: "unmatched" } });
    });
  }

  {
    const sales = buildSales({ today, members, memberships, branches, deskFor });
    memberData.invoices.push(...sales.invoices);
    memberData.payments.push(...sales.payments);
  }

  // Personal-training sessions take a room: a deterministic one at the branch where it happens (the room is only conflict-checked when set).
  const roomFor = (b: { id: string; branchId: string }): string | undefined => {
    const rooms = branches.find((x) => x.id === b.branchId)?.rooms ?? [];
    return rooms.length ? rooms[hash(b.id) % rooms.length]!.id : undefined;
  };

  // Refunds for finance to work on (M4): one request from the desk waiting for approval, one approved and paid back last week, one rejected.
  const refundSeed = (() => {
    const paidOnce = memberData.invoices
      .filter((i) => i.status === "paid" && ["mem_priya", "mem_rahul", "mem_sneha"].includes(i.memberId) && !i.purpose)
      .map((i) => ({ i, pay: memberData.payments.find((p) => p.invoiceId === i.id && p.status === "succeeded") }))
      .filter((x): x is { i: typeof x.i; pay: NonNullable<typeof x.pay> } => !!x.pay);
    const pick = (k: number) => paidOnce[k % paidOnce.length]!;
    const [a, b, c] = [pick(1), pick(2), pick(3)];
    const refunds: Refund[] = [];
    const requests: RefundRequest[] = [];
    const base = (x: typeof a, id: string, pct: number, reason: string, ageDays: number) => ({ id, tenantId: TENANT_ID, memberId: x.i.memberId, branchId: x.i.branchId, invoiceId: x.i.id, amountPaise: Math.round((x.i.totalPaise * pct) / 100), reason, source: "manual" as const, requestedBy: deskFor(x.i.branchId), requestedAt: createdAt(addDays(today, -ageDays)), idempotencyKey: `seed-${id}` });
    requests.push({ ...base(a, "rq_seed_pending", 25, "Member relocated and asked for part of the plan back", 1), status: "pending" });
    const done = base(b, "rq_seed_approved", 15, "Charged twice at the desk, one by card and one in cash", 8);
    refunds.push({ id: "rf_seed_1", tenantId: TENANT_ID, paymentId: b.pay.id, invoiceId: b.i.id, amountPaise: done.amountPaise, reason: done.reason, status: "completed", requestedBy: done.requestedBy, approvedBy: "u_finance", creditsReversed: 0, createdAt: createdAt(addDays(today, -7)), idempotencyKey: "seed-rf-1" });
    requests.push({ ...done, status: "approved", decidedBy: "u_finance", decidedAt: createdAt(addDays(today, -7)), refundId: "rf_seed_1" });
    requests.push({ ...base(c, "rq_seed_rejected", 60, "Wants most of the plan back after using it for three weeks", 5), status: "rejected", decidedBy: "u_finance", decidedAt: createdAt(addDays(today, -4)), decisionNote: "Outside the policy: the plan was mostly used." });
    return { refunds, requests };
  })();

  // GST numbers: consecutive within each branch and financial year, in the order the invoices were issued. A void invoice keeps its number.
  const numbered = (() => {
    const prefix = new Map(branches.map((b) => [b.id, b.invoicePrefix]));
    const last = new Map<string, NumberSeries>();
    const invoices = [...memberData.invoices].sort((a, b) => a.issuedOn.localeCompare(b.issuedOn) || a.id.localeCompare(b.id)).map((inv) => {
      const p = prefix.get(inv.branchId)!;
      const fy = financialYear(inv.issuedOn);
      const key = seriesKey(TENANT_ID, p, fy);
      const row = last.get(key) ?? { id: key, tenantId: TENANT_ID, prefix: p, financialYear: fy, last: 0 };
      row.last += 1;
      last.set(key, row);
      return { ...inv, number: formatNumber(p, fy, row.last) };
    });
    return { invoices, series: [...last.values()] };
  })();

  // The trainers’ books of clients (M2): plans, logs, reviews and today’s sessions for everyone else with a trainer.
  // Rahul has withdrawn his assessment consent since his assessment, so Coach Farah sees “Assessment consent withdrawn”.
  const rahulConsent = consents.find((c) => c.id === "cn_mem_rahul_assessments");
  if (rahulConsent) rahulConsent.withdrawnAt = createdAt(addDays(today, -9));
  const roster = buildRoster({ today, members, memberships, trainerAssignments, availability, deskFor, taken: memberData.bookings.flatMap((b) => (b.slotKey ? [b.slotKey] : [])) });

  const finance = buildFinanceSeed(memberData.payments, today);

  // Everyone else’s visits over the last four weeks, so the owner’s heat map and the desk’s history have something true to show. A visit is decided by a hash of member and day (the same
  // every time): one to four a week each, busier on weekdays, mostly 6 to 9 am and 5 to 8 pm. Never today, so the desk’s list for today stays its own.
  const visits: CheckIn[] = [];
  const hoursAt = [6, 6, 6, 7, 7, 7, 7, 8, 8, 9, 10, 12, 13, 17, 17, 18, 18, 18, 19, 19, 19, 20, 20, 21];
  for (const ms of memberships) {
    const m = members.find((x) => x.id === ms.memberId);
    if (!m || ms.status !== "active" || PERSONAS.some((p) => p.memberId === m.id)) continue;
    const rate = 2 + (hash(m.id) % 4);
    for (let back = 1; back <= 28; back++) {
      const date = addDays(today, -back);
      if (date < ms.startsOn) break;
      const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
      const roll = hash(`${m.id}${date}`) % 1000;
      if (roll >= (rate * 1000 * ([0.45, 1.25, 1.1, 1.15, 1.1, 1, 0.95] as const)[weekday]!) / 7) continue;
      const h = hoursAt[hash(`${m.id}${date}h`) % hoursAt.length]!;
      visits.push({ id: `ci_g_${m.id}_${date}`, tenantId: TENANT_ID, memberId: m.id, branchId: m.homeBranchId, membershipId: ms.id, at: istDateTime(date, `${String(h).padStart(2, "0")}:${String(hash(`${m.id}${date}m`) % 60).padStart(2, "0")}`), method: "qr", result: "allowed", visitDebited: false, recordedBy: deskFor(m.homeBranchId) });
    }
  }

  const notifications: Notification[] = [
    // Member: Arjun (mix of unread and read)
    { id: "ntf_seed_arjun_1", tenantId: TENANT_ID, recipientUserId: "u_member_arjun", kind: "review_shared", title: "Coach Meera shared a new review", body: "Strong squat depth this week. Keep the tempo steady.", link: "/m/progress/reviews", createdAt: istDateTime(today, "08:30"), readAt: null, sourceKey: "seed:arjun:review" },
    { id: "ntf_seed_arjun_2", tenantId: TENANT_ID, recipientUserId: "u_member_arjun", kind: "booking_confirmed", title: "Session booked with Coach Meera", body: `${formatDate(addDays(today, 1))}, 7:30 am at Andheri West.`, link: "/m/bookings", createdAt: istDateTime(addDays(today, -1), "16:15"), readAt: istDateTime(addDays(today, -1), "18:00"), sourceKey: "seed:arjun:booking" },
    { id: "ntf_seed_arjun_3", tenantId: TENANT_ID, recipientUserId: "u_member_arjun", kind: "plan_published", title: "New plan ready: Upper / Lower Split", body: "Updated by Coach Meera.", link: "/m/program", createdAt: istDateTime(addDays(today, -3), "10:00"), readAt: istDateTime(addDays(today, -3), "11:20"), sourceKey: "seed:arjun:plan" },
    // Member: Priya (overdue invoice)
    { id: "ntf_seed_priya_1", tenantId: TENANT_ID, recipientUserId: "u_member_priya", kind: "invoice_overdue", title: "Invoice overdue — pay to keep check-in", body: "Settle your open invoice in Membership.", link: "/m/membership", createdAt: istDateTime(today, "07:45"), readAt: null, sourceKey: "seed:priya:overdue" },
    { id: "ntf_seed_priya_2", tenantId: TENANT_ID, recipientUserId: "u_member_priya", kind: "booking_canceled", title: "Session canceled", body: "Free cancellation — session credit returned.", link: "/m/bookings", createdAt: istDateTime(addDays(today, -2), "14:00"), readAt: istDateTime(addDays(today, -2), "15:10"), sourceKey: "seed:priya:cancel" },
    // Member: Rahul
    { id: "ntf_seed_rahul_1", tenantId: TENANT_ID, recipientUserId: "u_member_rahul", kind: "plan_published", title: "New plan ready: Mobility & Core", body: "Starts after your freeze ends.", link: "/m/program", createdAt: istDateTime(addDays(today, -1), "12:00"), readAt: null, sourceKey: "seed:rahul:plan" },
    // Trainer: Meera
    { id: "ntf_seed_meera_1", tenantId: TENANT_ID, recipientUserId: "u_trainer_meera", kind: "client_workout_logged", title: "Arjun Kumar logged Upper Body", body: "12/12 sets completed.", link: "/t/clients/mem_arjun", createdAt: istDateTime(today, "08:05"), readAt: null, sourceKey: "seed:meera:workout" },
    { id: "ntf_seed_meera_2", tenantId: TENANT_ID, recipientUserId: "u_trainer_meera", kind: "client_pr_or_goal", title: "Arjun Kumar hit a new personal record", body: "Bench Press 80 kg × 5.", link: "/t/clients/mem_arjun", createdAt: istDateTime(addDays(today, -1), "19:30"), readAt: null, sourceKey: "seed:meera:pr" },
    { id: "ntf_seed_meera_3", tenantId: TENANT_ID, recipientUserId: "u_trainer_meera", kind: "client_assigned", title: "New client assigned: Rohan Deshmukh", body: "Andheri West, 3×/week strength.", link: "/t/clients/mem_arjun", createdAt: istDateTime(addDays(today, -4), "09:15"), readAt: istDateTime(addDays(today, -4), "10:00"), sourceKey: "seed:meera:assigned" },
    // Trainer: Farah
    { id: "ntf_seed_farah_1", tenantId: TENANT_ID, recipientUserId: "u_trainer_farah", kind: "client_missed_workouts", title: "Rahul Mehta missed 2 workouts in a row", body: "Check in or adjust his schedule.", link: "/t/clients/mem_rahul", createdAt: istDateTime(today, "09:00"), readAt: null, sourceKey: "seed:farah:missed" },
    // Front Desk: Andheri
    { id: "ntf_seed_desk_1", tenantId: TENANT_ID, recipientUserId: "u_desk_andheri", kind: "booking_made", title: "New booking with Coach Meera", body: `Arjun Kumar, ${formatDate(addDays(today, 1))}, 7:30 am.`, link: "/desk/bookings", createdAt: istDateTime(today, "08:20"), readAt: null, sourceKey: "seed:desk:booking" },
    { id: "ntf_seed_desk_2", tenantId: TENANT_ID, recipientUserId: "u_desk_andheri", kind: "refund_decided", title: `Refund approved (${formatRupees(150_000)})`, body: "Processed by finance.", link: "/desk/finance/refunds", createdAt: istDateTime(addDays(today, -1), "17:00"), readAt: istDateTime(addDays(today, -1), "17:30"), sourceKey: "seed:desk:refund" },
    // Finance
    { id: "ntf_seed_fin_1", tenantId: TENANT_ID, recipientUserId: "u_finance", kind: "large_refund_requested", title: `Large refund requested: ${formatRupees(450_000)}`, body: "Pending approval in Refunds.", link: "/desk/finance/refunds", createdAt: istDateTime(today, "09:10"), readAt: null, sourceKey: "seed:fin:refund" },
    // Branch manager: Bandra
    { id: "ntf_seed_bm_1", tenantId: TENANT_ID, recipientUserId: "u_bm_bandra", kind: "large_refund_requested", title: `Large refund requested: ${formatRupees(320_000)}`, body: "Bandra West, annual plan adjustment.", link: "/desk/finance/refunds", createdAt: istDateTime(today, "08:40"), readAt: null, sourceKey: "seed:bm:refund" },
    // Owner
    { id: "ntf_seed_owner_1", tenantId: TENANT_ID, recipientUserId: "u_owner", kind: "large_refund_requested", title: `Large refund requested: ${formatRupees(450_000)}`, body: "Andheri West, waiting in Refunds.", link: "/desk/finance/refunds", createdAt: istDateTime(today, "09:10"), readAt: null, sourceKey: "seed:owner:refund" },
  ];

  return {
    gatewayEvents: finance.gatewayEvents, gatewaySettlements: finance.gatewaySettlements,
    tenants, saasPlans, branches, users, staffRoles, members, trainerAssignments, membershipPlans, memberships, consents,
    creditLedger: [...creditLedger, ...memberData.creditLedger, ...roster.creditLedger],
    invoices: numbered.invoices, numberSeries: numbered.series, payments: finance.payments, refunds: refundSeed.refunds, refundRequests: refundSeed.requests, classes: [], bookings: [...memberData.bookings, ...roster.bookings].map((b) => (b.kind === "pt_session" && b.status !== "canceled" ? { ...b, roomId: roomFor(b) } : b)), checkIns: [...memberData.checkIns, ...visits],
    auditEvents: [],
    trainerAvailability: availability, trainerShifts: shifts, trainerLeave: leave, gymPolicies: [policies], notifications,
  };
}
