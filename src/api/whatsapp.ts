import { now } from "@/api/clock";
import { openDesk } from "@/api/desk";
import { ApiError } from "@/api/errors";
import { repos } from "@/api/repo";
import type { Session } from "@/app/session";
import { buildAuditEvent } from "@/domain/audit";
import { amountDuePaise } from "@/domain/billing";
import { istDateOf } from "@/domain/dates";
import type { Booking, Invoice } from "@/domain/types";
import {
  fillTemplate,
  whatsappLink,
  whatsappTemplateDef,
  whatsappWordingFor,
  type WhatsAppTemplateId,
  type WhatsAppTemplateVars,
} from "@/domain/whatsapp";
import { formatDate, formatRupees } from "@/lib/when";

export type OpenWhatsAppInput =
  | { kind: "payment_reminder"; memberId: string; invoiceId: string }
  | { kind: "renewal_reminder"; memberId: string; planName?: string }
  | { kind: "booking_confirmed"; bookingId: string };

export interface OpenWhatsAppResult {
  url: string;
  text: string;
  memberName: string;
}

const MARKETING_TEMPLATES = new Set<string>();

/**
 * Prepares a `wa.me` link for a member, logs `"WhatsApp opened by <staff>"` in the communications log
 * (`channel: "whatsapp"`, `status: "opened"`) and the audit log. Enforces branch scope, staff
 * permission (`message.send`), and marketing consent for marketing-type templates.
 */
export async function openWhatsApp(
  session: Session | null,
  input: OpenWhatsAppInput,
): Promise<OpenWhatsAppResult> {
  const c = await openDesk(session, "message.send");

  return repos.transaction(c.tenantId, async (tx) => {
    let memberId: string;
    let branchId: string;
    let invoice: Invoice | undefined;
    let booking: Booking | undefined;
    const vars: WhatsAppTemplateVars = {};

    const [tenant, staffUser] = await Promise.all([tx.gym.get(), tx.users.get(c.principal.userId)]);
    const staffName = staffUser?.name ?? "Staff";
    vars.gym = tenant?.name ?? "Ember Fitness";

    if (input.kind === "payment_reminder") {
      const [invoices, allPayments] = await Promise.all([
        tx.invoices.listForMember(input.memberId),
        tx.payments.listForMember(input.memberId),
      ]);
      invoice = invoices.find((i) => i.id === input.invoiceId);
      if (!invoice || invoice.tenantId !== c.tenantId || !c.branchIds.includes(invoice.branchId)) {
        throw new ApiError("not_found", "We couldn’t find that invoice. It may belong to another branch.");
      }
      memberId = invoice.memberId;
      branchId = invoice.branchId;
      const payments = allPayments.filter((p) => p.invoiceId === invoice!.id);
      const due = amountDuePaise(invoice, payments);
      vars.amount = formatRupees(due);
      vars.ends_on = formatDate(invoice.dueOn);
      vars.link = "https://app.ember.fitness/m/billing";
    } else if (input.kind === "renewal_reminder") {
      const m = await tx.members.get(input.memberId);
      if (!m || m.tenantId !== c.tenantId || !c.branchIds.includes(m.homeBranchId)) {
        throw new ApiError("not_found", "We couldn’t find that member. They may belong to another branch.");
      }
      memberId = m.id;
      branchId = m.homeBranchId;
      const memberships = await tx.memberships.listForMember(m.id);
      const current =
        memberships.find((ms) => ms.status === "active" || ms.status === "frozen" || ms.status === "expired") ??
        memberships[0];
      vars.plan = input.planName ?? "Membership";
      vars.ends_on = formatDate(current?.endsOn ?? c.today);
      vars.link = "https://app.ember.fitness/m/membership";
    } else {
      booking = await tx.bookings.get(input.bookingId);
      if (!booking || booking.tenantId !== c.tenantId || !c.branchIds.includes(booking.branchId)) {
        throw new ApiError("not_found", "We couldn’t find that booking. It may belong to another branch.");
      }
      memberId = booking.memberId;
      branchId = booking.branchId;
      vars.ends_on = formatDate(istDateOf(booking.startsAt));
      vars.link = "https://app.ember.fitness/m/bookings";
    }

    const [member, branch] = await Promise.all([tx.members.get(memberId), tx.branches.get(branchId)]);
    if (!member || member.tenantId !== c.tenantId || !c.branchIds.includes(member.homeBranchId)) {
      throw new ApiError("not_found", "We couldn’t find that member. They may belong to another branch.");
    }

    if (MARKETING_TEMPLATES.has(input.kind)) {
      const consents = await tx.consents.listForMembers([member.id]);
      const hasMarketing = consents.some((x) => x.scope === "marketing" && !x.withdrawnAt);
      if (!hasMarketing) {
        throw new ApiError("forbidden", "This member has not given marketing consent.");
      }
    }

    vars.name = member.name;
    vars.branch = branch?.name ?? "";

    const tpl = whatsappWordingFor(tenant ?? undefined, input.kind as WhatsAppTemplateId);
    const filled = fillTemplate(tpl.body, vars);
    if (!filled.ok) {
      throw new ApiError("invalid", filled.error);
    }

    const url = whatsappLink(member.phone, filled.text);
    if (!url) {
      throw new ApiError("invalid", "This member does not have a valid phone number.");
    }

    const detail = `WhatsApp opened by ${staffName}`;
    await tx.emailLog.put({
      id: `wa_${crypto.randomUUID()}`,
      tenantId: c.tenantId,
      memberId: member.id,
      invoiceId: invoice?.id,
      template: input.kind,
      channel: "whatsapp",
      to: member.phone,
      subject: `WhatsApp: ${whatsappTemplateDef(input.kind)?.title ?? input.kind}`,
      body: filled.text,
      status: "opened",
      detail,
      sentAt: c.nowIso,
    });

    await tx.audit.append(
      buildAuditEvent(
        c.principal,
        {
          action: "communication.send",
          reason: detail,
          entityType: invoice ? "invoice" : booking ? "booking" : "member",
          entityId: invoice?.id ?? booking?.id ?? member.id,
          memberId: member.id,
          details: {
            channel: "whatsapp",
            template: input.kind,
            to: member.phone,
            detail,
          },
        },
        `ae_${crypto.randomUUID()}`,
        now(),
      ),
    );

    return { url, text: filled.text, memberName: member.name };
  });
}
