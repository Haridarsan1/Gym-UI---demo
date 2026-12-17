import { createHash } from "node:crypto";
import type {
  AuditEvent, Booking, Branch, CheckIn, Consent, CreditLedgerEntry, EmailLogEntry, Exercise, GymPolicies, Invoice, Member, Membership, MemberSettings, Notification, Payment, StaffRole, Tenant,
  TrainerAssignment, TrainerReview, User, WorkoutLog, WorkoutPlanVersion,
} from "@/domain/types";
import * as s from "@server/db/schema";

/**
 * Domain record <-> table row, for every record the ports handle. The domain says `tenantId`; the table says `gym_id` (this file is where the two names meet).
 * A column that is null comes back as an absent field, the way the domain writes optional values, except the few fields the domain itself makes nullable
 * (`visitsRemaining`, and `tenantId` on users, audit events and exercises). Instants are stored as `timestamptz`, so they come back as UTC ISO strings.
 */

type Row<T extends { $inferSelect: unknown }> = T["$inferSelect"];
type Ins<T extends { $inferInsert: unknown }> = T["$inferInsert"];

/** Removes keys whose value is `undefined`, so a field that is absent in the domain is absent after a round trip. */
function clean<T extends object>(o: T): T {
  for (const k of Object.keys(o) as Array<keyof T>) if (o[k] === undefined) delete o[k];
  return o;
}
const nn = <T>(v: T | null): T | undefined => (v === null ? undefined : v);
const at = (d: Date | null): string | undefined => (d === null ? undefined : d.toISOString());
const when = (iso: string): Date => new Date(iso);
const whenOpt = (iso: string | undefined): Date | null => (iso === undefined ? null : new Date(iso));

/** What the invitation lookup compares: a hash of the link’s token, never the token (BACKEND.md section 8). */
export const inviteTokenHash = (token: string): string => createHash("sha256").update(token, "utf8").digest("hex");

export const gymFromRow = (r: Row<typeof s.gyms>): Tenant => clean({
  id: r.id, name: r.name, slug: r.slug, gstin: nn(r.gstin), legalName: nn(r.legalName), logoUrl: nn(r.logoUrl), address: nn(r.address), emailTemplates: nn(r.emailTemplates), whatsappTemplates: nn(r.whatsappTemplates),
  ptPricing: nn(r.ptPricing), currency: r.currency as "INR", timeZone: r.timeZone, subscription: r.subscription, createdAt: r.createdAt.toISOString(),
});
export const gymToRow = (t: Tenant): Ins<typeof s.gyms> => ({
  id: t.id, slug: t.slug, name: t.name, legalName: t.legalName ?? null, gstin: t.gstin ?? null, logoUrl: t.logoUrl ?? null, address: t.address ?? null, emailTemplates: t.emailTemplates ?? null, whatsappTemplates: t.whatsappTemplates ?? null,
  ptPricing: t.ptPricing ?? null, currency: t.currency, timeZone: t.timeZone, subscription: t.subscription, createdAt: when(t.createdAt),
});

export const userFromRow = (r: Row<typeof s.users>): User => clean({
  id: r.id, tenantId: r.gymId, name: r.name, email: nn(r.email), phone: nn(r.phone), role: r.role as User["role"], status: r.status as User["status"], mfaEnabled: r.mfaEnabled,
  memberId: nn(r.memberId), login: nn(r.login), createdAt: r.createdAt.toISOString(),
});
export const userToRow = (u: User): Ins<typeof s.users> => ({
  id: u.id, gymId: u.tenantId, name: u.name, email: u.email ?? null, phone: u.phone ?? null, role: u.role, status: u.status, mfaEnabled: u.mfaEnabled, memberId: u.memberId ?? null,
  login: u.login ?? null, createdAt: when(u.createdAt),
});

export const staffFromRow = (r: Row<typeof s.staffRoles>): StaffRole => ({ id: r.id, tenantId: r.gymId, userId: r.userId, role: r.role as StaffRole["role"], branchIds: r.branchIds, limits: r.limits });
export const staffToRow = (x: StaffRole): Ins<typeof s.staffRoles> => ({ id: x.id, gymId: x.tenantId, userId: x.userId, role: x.role, branchIds: x.branchIds, limits: x.limits });

export const branchFromRow = (r: Row<typeof s.branches>): Branch => clean({
  id: r.id, tenantId: r.gymId, name: r.name, city: r.city, address: nn(r.address), stateCode: r.stateCode, invoicePrefix: r.invoicePrefix, hours: r.hours, rooms: r.rooms, active: r.active,
});
export const branchToRow = (b: Branch): Ins<typeof s.branches> => ({
  id: b.id, gymId: b.tenantId, name: b.name, city: b.city, address: b.address ?? null, stateCode: b.stateCode, invoicePrefix: b.invoicePrefix, hours: b.hours, rooms: b.rooms, active: b.active,
});

export const policiesFromRow = (r: Row<typeof s.gymPolicies>): GymPolicies => {
  const { gymId, ...rest } = r;
  return { ...rest, tenantId: gymId };
};
export const policiesToRow = (p: GymPolicies): Ins<typeof s.gymPolicies> => {
  const { tenantId, ...rest } = p;
  return { ...rest, gymId: tenantId };
};

export const memberFromRow = (r: Row<typeof s.members>): Member => clean({
  id: r.id, tenantId: r.gymId, userId: nn(r.userId), name: r.name, phone: r.phone, email: nn(r.email), dateOfBirth: nn(r.dateOfBirth), gender: nn(r.gender) as Member["gender"],
  homeBranchId: r.homeBranchId, joinedOn: r.joinedOn, qrToken: r.qrToken, emergencyContact: nn(r.emergencyContact), leadSource: nn(r.leadSource), sharesContactWith: nn(r.sharesContactWith),
  importBatchId: nn(r.importBatchId), appInvite: nn(r.appInvite), archivedAt: at(r.archivedAt),
});
export const memberToRow = (m: Member): Ins<typeof s.members> => ({
  id: m.id, gymId: m.tenantId, userId: m.userId ?? null, name: m.name, phone: m.phone, email: m.email ?? null, dateOfBirth: m.dateOfBirth ?? null, gender: m.gender ?? null,
  homeBranchId: m.homeBranchId, joinedOn: m.joinedOn, qrToken: m.qrToken, emergencyContact: m.emergencyContact ?? null, leadSource: m.leadSource ?? null,
  sharesContactWith: m.sharesContactWith ?? null, importBatchId: m.importBatchId ?? null, appInvite: m.appInvite ?? null,
  inviteTokenHash: m.appInvite ? inviteTokenHash(m.appInvite.token) : null, archivedAt: whenOpt(m.archivedAt),
});

export const consentFromRow = (r: Row<typeof s.consents>): Consent => clean({
  id: r.id, tenantId: r.gymId, memberId: r.memberId, scope: r.scope as Consent["scope"], grantedAt: r.grantedAt.toISOString(), withdrawnAt: at(r.withdrawnAt), noticeVersion: r.noticeVersion, recordedBy: r.recordedBy,
});
export const consentToRow = (c: Consent): Ins<typeof s.consents> => ({
  id: c.id, gymId: c.tenantId, memberId: c.memberId, scope: c.scope, grantedAt: when(c.grantedAt), withdrawnAt: whenOpt(c.withdrawnAt), noticeVersion: c.noticeVersion, recordedBy: c.recordedBy,
});

export const assignmentFromRow = (r: Row<typeof s.trainerAssignments>): TrainerAssignment => clean({
  id: r.id, tenantId: r.gymId, memberId: r.memberId, trainerId: r.trainerId, effectiveFrom: r.effectiveFrom, effectiveTo: nn(r.effectiveTo), assignedBy: r.assignedBy, reason: nn(r.reason),
});
export const assignmentToRow = (a: TrainerAssignment): Ins<typeof s.trainerAssignments> => ({
  id: a.id, gymId: a.tenantId, memberId: a.memberId, trainerId: a.trainerId, effectiveFrom: a.effectiveFrom, effectiveTo: a.effectiveTo ?? null, assignedBy: a.assignedBy, reason: a.reason ?? null,
});

export const membershipFromRow = (r: Row<typeof s.memberships>): Membership => clean({
  id: r.id, tenantId: r.gymId, memberId: r.memberId, planId: r.planId, terms: r.terms, status: r.status as Membership["status"], startsOn: r.startsOn, endsOn: nn(r.endsOn),
  visitsRemaining: r.visitsRemaining, freezes: r.freezes, graceUntil: nn(r.graceUntil), graceDays: nn(r.graceDays), canceledEffectiveOn: nn(r.canceledEffectiveOn), cancelReason: nn(r.cancelReason),
  autoRenew: r.autoRenew, autoRenewMethod: nn(r.autoRenewMethod) as Membership["autoRenewMethod"], renewsMembershipId: nn(r.renewsMembershipId), upgradeOf: nn(r.upgradeOf), invoiceId: nn(r.invoiceId),
  createdAt: r.createdAt.toISOString(),
});
export const membershipToRow = (m: Membership): Ins<typeof s.memberships> => ({
  id: m.id, gymId: m.tenantId, memberId: m.memberId, planId: m.planId, terms: m.terms, status: m.status, startsOn: m.startsOn, endsOn: m.endsOn ?? null, visitsRemaining: m.visitsRemaining,
  freezes: m.freezes, graceUntil: m.graceUntil ?? null, graceDays: m.graceDays ?? null, canceledEffectiveOn: m.canceledEffectiveOn ?? null, cancelReason: m.cancelReason ?? null, autoRenew: m.autoRenew,
  autoRenewMethod: m.autoRenewMethod ?? null, renewsMembershipId: m.renewsMembershipId ?? null, upgradeOf: m.upgradeOf ?? null, invoiceId: m.invoiceId ?? null, createdAt: when(m.createdAt),
});

export const invoiceFromRow = (r: Row<typeof s.invoices>): Invoice => clean({
  id: r.id, tenantId: r.gymId, number: r.number, memberId: r.memberId, membershipId: nn(r.membershipId), branchId: r.branchId, placeOfSupply: r.placeOfSupply, issuedOn: r.issuedOn, dueOn: r.dueOn,
  lines: r.lines, discountPaise: r.discountPaise, subtotalPaise: r.subtotalPaise, taxPaise: r.taxPaise, totalPaise: r.totalPaise, status: r.status as Invoice["status"], purpose: nn(r.purpose),
  createdAt: r.createdAt.toISOString(),
});
export const invoiceToRow = (i: Invoice): Ins<typeof s.invoices> => ({
  id: i.id, gymId: i.tenantId, number: i.number, memberId: i.memberId, membershipId: i.membershipId ?? null, branchId: i.branchId, placeOfSupply: i.placeOfSupply, issuedOn: i.issuedOn, dueOn: i.dueOn,
  lines: i.lines, discountPaise: i.discountPaise, subtotalPaise: i.subtotalPaise, taxPaise: i.taxPaise, totalPaise: i.totalPaise, status: i.status, purpose: i.purpose ?? null, createdAt: when(i.createdAt),
});

export const paymentFromRow = (r: Row<typeof s.payments>): Payment => clean({
  id: r.id, tenantId: r.gymId, invoiceId: r.invoiceId, memberId: r.memberId, branchId: r.branchId, method: r.method as Payment["method"], amountPaise: r.amountPaise, status: r.status as Payment["status"],
  receivedAt: r.receivedAt.toISOString(), receivedBy: nn(r.receivedBy), receiptNumber: nn(r.receiptNumber), reference: nn(r.reference), gatewayEventId: nn(r.gatewayEventId), failureReason: nn(r.failureReason),
  idempotencyKey: r.idempotencyKey, reconciliation: r.reconciliation,
});
export const paymentToRow = (p: Payment): Ins<typeof s.payments> => ({
  id: p.id, gymId: p.tenantId, invoiceId: p.invoiceId, memberId: p.memberId, branchId: p.branchId, method: p.method, amountPaise: p.amountPaise, status: p.status, receivedAt: when(p.receivedAt),
  receivedBy: p.receivedBy ?? null, receiptNumber: p.receiptNumber ?? null, reference: p.reference ?? null, gatewayEventId: p.gatewayEventId ?? null, failureReason: p.failureReason ?? null,
  idempotencyKey: p.idempotencyKey, reconciliation: p.reconciliation,
});

export const checkInFromRow = (r: Row<typeof s.checkIns>): CheckIn => clean({
  id: r.id, tenantId: r.gymId, memberId: r.memberId, branchId: r.branchId, membershipId: nn(r.membershipId), at: r.at.toISOString(), method: r.method as CheckIn["method"],
  result: r.result as CheckIn["result"], message: nn(r.message), visitDebited: r.visitDebited, recordedBy: r.recordedBy, overriddenBy: nn(r.overriddenBy), overrideReason: nn(r.overrideReason),
});
export const checkInToRow = (c: CheckIn): Ins<typeof s.checkIns> => ({
  id: c.id, gymId: c.tenantId, memberId: c.memberId, branchId: c.branchId, membershipId: c.membershipId ?? null, at: when(c.at), method: c.method, result: c.result, message: c.message ?? null,
  visitDebited: c.visitDebited, recordedBy: c.recordedBy, overriddenBy: c.overriddenBy ?? null, overrideReason: c.overrideReason ?? null,
});

export const emailFromRow = (r: Row<typeof s.emailLog>): EmailLogEntry => clean({
  id: r.id, tenantId: r.gymId, memberId: nn(r.memberId), userId: nn(r.userId), bookingId: nn(r.bookingId), invoiceId: nn(r.invoiceId), template: r.template as EmailLogEntry["template"], to: nn(r.toAddress),
  subject: r.subject, body: r.body, status: r.status as EmailLogEntry["status"], channel: r.channel as EmailLogEntry["channel"], detail: nn(r.detail), attempts: nn(r.attempts), lastAttemptAt: at(r.lastAttemptAt), campaign: nn(r.campaign),
  sentAt: r.sentAt.toISOString(),
});
export const emailToRow = (e: EmailLogEntry): Ins<typeof s.emailLog> => ({
  id: e.id, gymId: e.tenantId, memberId: e.memberId ?? null, userId: e.userId ?? null, bookingId: e.bookingId ?? null, invoiceId: e.invoiceId ?? null, template: e.template, toAddress: e.to ?? null,
  subject: e.subject, body: e.body, status: e.status, channel: e.channel ?? "email", detail: e.detail ?? null, attempts: e.attempts ?? null, lastAttemptAt: whenOpt(e.lastAttemptAt), campaign: e.campaign ?? null, sentAt: when(e.sentAt),
});

export const memberSettingsFromRow = (r: Row<typeof s.memberSettings>): MemberSettings => ({
  id: r.id, tenantId: r.gymId, memberId: r.memberId, email: r.email, soundOn: r.soundOn, hapticsOn: r.hapticsOn, updatedAt: r.updatedAt.toISOString(),
});

export const auditFromRow = (r: Row<typeof s.auditEvents>): AuditEvent => clean({
  id: r.id, tenantId: r.gymId, actorId: r.actorId, actorRole: r.actorRole as AuditEvent["actorRole"], at: r.at.toISOString(), action: r.action as AuditEvent["action"],
  reason: nn(r.reason), entityType: r.entityType, entityId: r.entityId, memberId: nn(r.memberId), details: nn(r.details),
});
export const auditToRow = (a: AuditEvent): Ins<typeof s.auditEvents> => ({
  id: a.id, gymId: a.tenantId, actorId: a.actorId, actorRole: a.actorRole, at: when(a.at), action: a.action, reason: a.reason ?? null, entityType: a.entityType, entityId: a.entityId,
  memberId: a.memberId ?? null, details: a.details ?? null,
});

export const creditFromRow = (r: Row<typeof s.creditLedger>): CreditLedgerEntry => clean({
  id: r.id, tenantId: r.gymId, memberId: r.memberId, membershipId: nn(r.membershipId), kind: r.kind as CreditLedgerEntry["kind"], credits: r.credits, direction: nn(r.direction) as CreditLedgerEntry["direction"],
  bookingId: nn(r.bookingId), refEntryId: nn(r.refEntryId), expiresOn: nn(r.expiresOn), reason: nn(r.reason), createdBy: r.createdBy, createdAt: r.createdAt.toISOString(), idempotencyKey: r.idempotencyKey,
});
export const creditToRow = (c: CreditLedgerEntry): Ins<typeof s.creditLedger> => ({
  id: c.id, gymId: c.tenantId, memberId: c.memberId, membershipId: c.membershipId ?? null, kind: c.kind, credits: c.credits, direction: c.direction ?? null, bookingId: c.bookingId ?? null,
  refEntryId: c.refEntryId ?? null, expiresOn: c.expiresOn ?? null, reason: c.reason ?? null, createdBy: c.createdBy, createdAt: when(c.createdAt), idempotencyKey: c.idempotencyKey,
});

export const bookingFromRow = (r: Row<typeof s.bookings>): Booking => clean({
  id: r.id, tenantId: r.gymId, memberId: r.memberId, branchId: r.branchId, kind: r.kind as Booking["kind"], trainerId: nn(r.trainerId), classId: nn(r.classId), roomId: nn(r.roomId),
  startsAt: r.startsAt.toISOString(), endsAt: r.endsAt.toISOString(), status: r.status as Booking["status"], creditEntryId: nn(r.creditEntryId), slotKey: nn(r.slotKey), canceledAt: at(r.canceledAt),
  cancelReason: nn(r.cancelReason), createdBy: r.createdBy, createdAt: r.createdAt.toISOString(), idempotencyKey: r.idempotencyKey,
});
export const bookingToRow = (b: Booking): Ins<typeof s.bookings> => ({
  id: b.id, gymId: b.tenantId, memberId: b.memberId, branchId: b.branchId, kind: b.kind, trainerId: b.trainerId ?? null, classId: b.classId ?? null, roomId: b.roomId ?? null,
  startsAt: when(b.startsAt), endsAt: when(b.endsAt), status: b.status, creditEntryId: b.creditEntryId ?? null, slotKey: b.slotKey ?? null, canceledAt: whenOpt(b.canceledAt),
  cancelReason: b.cancelReason ?? null, createdBy: b.createdBy, createdAt: when(b.createdAt), idempotencyKey: b.idempotencyKey,
});

export const exerciseFromRow = (r: Row<typeof s.exercises>): Exercise => clean({
  id: r.id, tenantId: r.gymId, name: r.name, category: r.category as Exercise["category"], muscleGroups: r.muscleGroups, equipment: r.equipment, instructions: r.instructions,
  mediaUrl: nn(r.mediaUrl), substitutionIds: r.substitutionIds, archived: r.archived, createdBy: nn(r.createdBy),
});
export const exerciseToRow = (e: Exercise): Ins<typeof s.exercises> => ({
  id: e.id, gymId: e.tenantId, name: e.name, category: e.category, muscleGroups: e.muscleGroups, equipment: e.equipment, instructions: e.instructions, mediaUrl: e.mediaUrl ?? null,
  substitutionIds: e.substitutionIds, archived: e.archived, createdBy: e.createdBy ?? null,
});

export const planVersionFromRow = (r: Row<typeof s.workoutPlanVersions>): WorkoutPlanVersion => clean({
  id: r.id, tenantId: r.gymId, memberId: r.memberId, programId: r.programId, versionNumber: r.versionNumber, name: r.name, status: r.status as WorkoutPlanVersion["status"], startsOn: r.startsOn,
  publishedAt: at(r.publishedAt), authorId: r.authorId, notes: nn(r.notes), days: r.days,
});
export const planVersionToRow = (v: WorkoutPlanVersion): Ins<typeof s.workoutPlanVersions> => ({
  id: v.id, gymId: v.tenantId, memberId: v.memberId, programId: v.programId, versionNumber: v.versionNumber, name: v.name, status: v.status, startsOn: v.startsOn, publishedAt: whenOpt(v.publishedAt),
  authorId: v.authorId, notes: v.notes ?? null, days: v.days,
});

export const workoutLogFromRow = (r: Row<typeof s.workoutLogs>): WorkoutLog => clean({
  id: r.id, tenantId: r.gymId, memberId: r.memberId, planVersionId: r.planVersionId, weekIndex: r.weekIndex, dayIndex: r.dayIndex, scheduledOn: r.scheduledOn, status: r.status as WorkoutLog["status"],
  startedAt: at(r.startedAt), completedAt: at(r.completedAt), entries: r.entries, effort: nn(r.effort), notes: nn(r.notes), feedback: nn(r.feedback), enteredBy: r.enteredBy,
  enteredByRole: r.enteredByRole as WorkoutLog["enteredByRole"], corrections: r.corrections, idempotencyKey: r.idempotencyKey,
});
export const workoutLogToRow = (l: WorkoutLog): Ins<typeof s.workoutLogs> => ({
  id: l.id, gymId: l.tenantId, memberId: l.memberId, planVersionId: l.planVersionId, weekIndex: l.weekIndex, dayIndex: l.dayIndex, scheduledOn: l.scheduledOn, status: l.status,
  startedAt: whenOpt(l.startedAt), completedAt: whenOpt(l.completedAt), entries: l.entries, effort: l.effort ?? null, notes: l.notes ?? null, feedback: l.feedback ?? null, enteredBy: l.enteredBy,
  enteredByRole: l.enteredByRole, corrections: l.corrections, idempotencyKey: l.idempotencyKey,
});

export const reviewFromRow = (r: Row<typeof s.trainerReviews>): TrainerReview => clean({
  id: r.id, tenantId: r.gymId, memberId: r.memberId, kind: r.kind as TrainerReview["kind"], authorId: r.authorId, body: r.body, effort: nn(r.effort), recovery: nn(r.recovery), obstacles: nn(r.obstacles),
  followUpOn: nn(r.followUpOn), createdAt: r.createdAt.toISOString(), readByMemberAt: at(r.readByMemberAt),
});
export const reviewToRow = (v: TrainerReview): Ins<typeof s.trainerReviews> => ({
  id: v.id, gymId: v.tenantId, memberId: v.memberId, kind: v.kind, authorId: v.authorId, body: v.body, effort: v.effort ?? null, recovery: v.recovery ?? null, obstacles: v.obstacles ?? null,
  followUpOn: v.followUpOn ?? null, createdAt: when(v.createdAt), readByMemberAt: whenOpt(v.readByMemberAt),
});

export const notificationFromRow = (r: Row<typeof s.notifications>): Notification => ({
  ...clean({
    id: r.id, tenantId: r.gymId, recipientUserId: r.recipientUserId, kind: r.kind as Notification["kind"], title: r.title, body: nn(r.body), link: r.link,
    createdAt: r.createdAt.toISOString(), sourceKey: r.sourceKey,
  }),
  readAt: r.readAt ? r.readAt.toISOString() : null,
});
export const notificationToRow = (n: Notification): Ins<typeof s.notifications> => ({
  id: n.id, gymId: n.tenantId, recipientUserId: n.recipientUserId, kind: n.kind, title: n.title, body: n.body ?? null, link: n.link,
  createdAt: when(n.createdAt), readAt: whenOpt(n.readAt ?? undefined), sourceKey: n.sourceKey,
});
