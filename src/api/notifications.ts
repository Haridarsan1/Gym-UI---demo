import { open } from "@/api/context";
import { now } from "@/api/clock";
import { repos, type GymRepos } from "@/api/repo";
import { creditBalance } from "@/domain/credits";
import { addDays, istDateOf, istDayRange, todayIST } from "@/domain/dates";
import { assignmentOn, currentMembership } from "@/domain/membership";
import type { Role } from "@/domain/roles";
import type { Notification, NotificationKind } from "@/domain/types";
import { formatDate, formatRupees } from "@/lib/when";
import type { Session } from "@/app/session";

export interface PushNotificationInput {
  recipientUserId: string;
  kind: NotificationKind;
  title: string;
  body?: string;
  link: string;
  sourceKey: string;
  createdAt?: string;
}

function clampTitle(title: string): string {
  const trimmed = title.trim();
  return trimmed.length <= 60 ? trimmed : `${trimmed.slice(0, 59)}…`;
}

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `ntf_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `ntf_${Math.random().toString(36).slice(2, 14)}`;
}

/** Write a notification through the repository port (idempotent on `sourceKey` per gym). */
export async function pushNotification(
  tenantId: string,
  input: PushNotificationInput,
  repoOverride?: GymRepos,
): Promise<Notification> {
  const r = repoOverride ?? repos.forGym(tenantId);
  return r.notifications.add({
    id: makeId(),
    tenantId,
    recipientUserId: input.recipientUserId,
    kind: input.kind,
    title: clampTitle(input.title),
    ...(input.body ? { body: input.body } : {}),
    link: input.link,
    createdAt: input.createdAt ?? now().toISOString(),
    readAt: null,
    sourceKey: input.sourceKey,
  });
}

/** Notify the signed-in member account linked to `memberId`, if one exists. */
export async function notifyMemberUser(
  tenantId: string,
  memberId: string,
  input: Omit<PushNotificationInput, "recipientUserId">,
  repoOverride?: GymRepos,
): Promise<Notification | undefined> {
  const r = repoOverride ?? repos.forGym(tenantId);
  const users = await r.users.listByGym();
  const user = users.find((u) => u.memberId === memberId && u.status === "active");
  if (!user) return undefined;
  return pushNotification(tenantId, { ...input, recipientUserId: user.id }, r);
}

/** Notify active staff in `roles` who have access to `branchId` (owners see all branches). */
export async function notifyBranchStaff(
  tenantId: string,
  branchId: string,
  roles: Role[],
  input: Omit<PushNotificationInput, "recipientUserId">,
  repoOverride?: GymRepos,
): Promise<void> {
  const r = repoOverride ?? repos.forGym(tenantId);
  const [users, staffRoles] = await Promise.all([r.users.listByGym(), r.staff.listByGym()]);
  const staffByUser = new Map(staffRoles.map((s) => [s.userId, s]));
  const targets = users.filter((u) => {
    if (u.status !== "active" || !roles.includes(u.role)) return false;
    if (u.role === "owner") return true;
    const sr = staffByUser.get(u.id);
    if (!sr || sr.branchIds.length === 0) return u.role === "finance";
    return sr.branchIds.includes(branchId);
  });
  await Promise.all(
    targets.map((u) =>
      pushNotification(
        tenantId,
        {
          ...input,
          recipientUserId: u.id,
          sourceKey: `${input.sourceKey}:u:${u.id}`,
        },
        r,
      ),
    ),
  );
}

/** Notify the trainer currently assigned to `memberId` on `onDate`, if any. */
export async function notifyAssignedTrainer(
  tenantId: string,
  memberId: string,
  onDate: string,
  input: Omit<PushNotificationInput, "recipientUserId">,
  repoOverride?: GymRepos,
): Promise<void> {
  const r = repoOverride ?? repos.forGym(tenantId);
  const assignments = await r.trainerAssignments.listForMember(memberId);
  const current = assignments.find((a) => assignmentOn([a], onDate));
  if (!current) return;
  await pushNotification(
    tenantId,
    {
      ...input,
      recipientUserId: current.trainerId,
      sourceKey: `${input.sourceKey}:t:${current.trainerId}`,
    },
    r,
  );
}

function diffDays(targetDay: string, fromDay: string): number {
  const a = Date.parse(`${targetDay}T00:00:00Z`);
  const b = Date.parse(`${fromDay}T00:00:00Z`);
  return Math.round((a - b) / 86_400_000);
}

/**
 * In demo mode, time-based notifications (renewal due, overdue invoices, expiring credits,
 * missed-workout streaks, daily owner/manager summary) are generated idempotently on read.
 * In production, `pg-boss` scheduled jobs will write these rows (see docs/BACKEND.md).
 */
export async function ensureTimedNotifications(
  principal: { userId: string; tenantId: string | null; role: Role; branchIds: string[]; memberId?: string },
  atDate = now(),
): Promise<void> {
  if (!principal.tenantId) return;
  const r = repos.forGym(principal.tenantId);
  const today = todayIST(atDate);
  const nowIso = atDate.toISOString();

  if (principal.role === "member" && principal.memberId) {
    const [memberships, invoices] = await Promise.all([
      r.memberships.listForMember(principal.memberId),
      r.invoices.listForMember(principal.memberId),
    ]);
    const current = currentMembership(memberships);
    if (current?.endsOn) {
      const days = diffDays(current.endsOn, today);
      if (days === 10 || days === 3 || days === 0) {
        const title = `Membership ends on ${formatDate(current.endsOn)}`;
        await pushNotification(
          principal.tenantId,
          {
            recipientUserId: principal.userId,
            kind: "renewal_due",
            title,
            body: `Review your plan options before ${formatDate(current.endsOn)}.`,
            link: "/m/membership",
            sourceKey: `renewal_due:${current.id}:${days}:${today}`,
            createdAt: nowIso,
          },
          r,
        );
      }
    }
    const overdue = invoices.filter((inv) => inv.status === "open" && inv.dueOn < today);
    for (const inv of overdue.slice(0, 3)) {
      await pushNotification(
        principal.tenantId,
        {
          recipientUserId: principal.userId,
          kind: "invoice_overdue",
          title: `Invoice ${inv.number} is overdue`,
          body: `Due on ${formatDate(inv.dueOn)}. Pay online or at the desk.`,
          link: "/m/membership",
          sourceKey: `invoice_overdue:${inv.id}:${today}`,
          createdAt: nowIso,
        },
        r,
      );
    }
    return;
  }

  if (principal.role === "trainer") {
    const assignments = await r.trainerAssignments.listForTrainer(principal.userId);
    const activeClientIds = [...new Set(assignments.filter((a) => !a.effectiveTo || a.effectiveTo >= today).map((a) => a.memberId))];
    if (activeClientIds.length === 0) return;
    const members = await r.members.getMany(activeClientIds);
    const memberById = new Map(members.map((m) => [m.id, m]));
    for (const memberId of activeClientIds) {
      const member = memberById.get(memberId);
      if (!member) continue;
      const [ledger, logs] = await Promise.all([
        r.creditLedger.listForMember(memberId),
        r.workoutLogs.listForMember(memberId),
      ]);
      const bal = creditBalance(ledger);
      const expiringSoon =
        bal.available > 0 &&
        ledger.some(
          (e) =>
            e.kind === "purchase" &&
            e.expiresOn &&
            diffDays(e.expiresOn, today) >= 0 &&
            diffDays(e.expiresOn, today) <= 7,
        );
      if (expiringSoon) {
        await pushNotification(
          principal.tenantId,
          {
            recipientUserId: principal.userId,
            kind: "credits_expiring",
            title: `${member.name}’s sessions expire soon`,
            body: `${bal.available} sessions left — help them book before expiry.`,
            link: `/t/clients/${memberId}`,
            sourceKey: `credits_expiring:${memberId}:${today}`,
            createdAt: nowIso,
          },
          r,
        );
      }
      const settled = logs
        .filter((l) => l.status !== "draft")
        .sort((a, b) => (a.scheduledOn < b.scheduledOn ? 1 : -1));
      if (settled.length >= 2 && settled[0].status === "skipped" && settled[1].status === "skipped") {
        await pushNotification(
          principal.tenantId,
          {
            recipientUserId: principal.userId,
            kind: "client_missed_workouts",
            title: `${member.name} missed 2 workouts in a row`,
            body: "Check in or adjust their plan.",
            link: `/t/clients/${memberId}`,
            sourceKey: `missed_2:${memberId}:${settled[0].scheduledOn}`,
            createdAt: nowIso,
          },
          r,
        );
      }
    }
    return;
  }

  if (principal.role === "owner" || principal.role === "branch_manager") {
    const yesterday = addDays(today, -1);
    const { from, to } = istDayRange(yesterday);
    const allBranches = await r.branches.list();
    const scopedBranches =
      principal.role === "owner"
        ? allBranches
        : allBranches.filter((b) => principal.branchIds.includes(b.id));
    if (scopedBranches.length === 0) return;

    const checkInCounts = await Promise.all(
      scopedBranches.map((b) => r.checkIns.listForBranchBetween(b.id, from, to)),
    );
    const totalCheckIns = checkInCounts.reduce(
      (sum, list) => sum + list.filter((c) => c.result === "allowed" || c.result === "override").length,
      0,
    );

    const activeMembers = await r.members.listActive(scopedBranches.map((b) => b.id));
    const paymentLists = await Promise.all(activeMembers.map((m) => r.payments.listForMember(m.id)));
    const collectedPaise = paymentLists
      .flat()
      .filter((p) => p.status === "succeeded" && istDateOf(p.receivedAt) === yesterday)
      .reduce((sum, p) => sum + p.amountPaise, 0);
    await pushNotification(
      principal.tenantId,
      {
        recipientUserId: principal.userId,
        kind: "daily_summary",
        title: `${formatDate(yesterday)}: ${totalCheckIns} check-ins, ${formatRupees(collectedPaise)} collected`,
        body: `Daily branch summary for ${formatDate(yesterday)}.`,
        link: "/owner",
        sourceKey: `daily_summary:${principal.userId}:${yesterday}`,
        createdAt: nowIso,
      },
      r,
    );
  }
}

export async function listMyNotifications(
  session: Session | null,
  opts?: { limit?: number; offset?: number },
): Promise<Notification[]> {
  const { principal } = await open(session);
  if (!principal.tenantId) return [];
  await ensureTimedNotifications(principal);
  return repos.forGym(principal.tenantId).notifications.listForUser(principal.userId, opts);
}

export async function getUnreadNotificationCount(session: Session | null): Promise<number> {
  const { principal } = await open(session);
  if (!principal.tenantId) return 0;
  await ensureTimedNotifications(principal);
  return repos.forGym(principal.tenantId).notifications.unreadCount(principal.userId);
}

export async function markNotificationRead(session: Session | null, id: string): Promise<void> {
  const { principal } = await open(session);
  if (!principal.tenantId) return;
  await repos.forGym(principal.tenantId).notifications.markRead(principal.userId, id);
}

export async function markAllNotificationsRead(session: Session | null): Promise<void> {
  const { principal } = await open(session);
  if (!principal.tenantId) return;
  await repos.forGym(principal.tenantId).notifications.markAllRead(principal.userId);
}
