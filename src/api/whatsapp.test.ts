import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { setNow } from "@/api/clock";
import { getDues } from "@/api/dues";
import { isApiError } from "@/api/errors";
import { openWhatsApp } from "@/api/whatsapp";
import { DEMO_ACCOUNTS } from "@/app/demoAccounts";
import type { Session } from "@/app/session";
import { resetDemo } from "@/demo";
import { db } from "@/demo/db";

const as = (userId: string): Session => {
  const a = DEMO_ACCOUNTS.find((x) => x.userId === userId)!;
  return {
    userId: a.userId,
    name: a.name,
    role: a.role,
    tenantId: a.tenantId,
    branchIds: a.branchIds,
    memberId: a.memberId,
    limits: a.limits,
  };
};

const err = async (p: Promise<unknown>) => {
  try {
    await p;
    return { code: "resolved", message: "" };
  } catch (e) {
    return isApiError(e) ? { code: e.code, message: e.message } : { code: "other", message: String(e) };
  }
};

const deskBandra = as("u_desk_bandra");
const bmBandra = as("u_bm_bandra");
const owner = as("u_owner");
const memberSession = as("u_member_arjun");

beforeEach(async () => {
  setNow(new Date("2026-11-17T06:30:00.000Z"));
  await resetDemo();
});

afterAll(() => {
  setNow(null);
});

describe("openWhatsApp", () => {
  it("logs 'WhatsApp opened by <staff>' in the communications log and audit log for a dues reminder", async () => {
    const dues = await getDues(deskBandra);
    const target = dues.rows.find((r) => r.phone);
    expect(target).toBeDefined();

    const res = await openWhatsApp(deskBandra, {
      kind: "payment_reminder",
      memberId: target!.memberId,
      invoiceId: target!.invoiceId,
    });
    expect(res.url).toMatch(/^https:\/\/wa\.me\/91\d{10}\?text=/);
    expect(decodeURIComponent(res.url)).toContain(target!.name);

    const log = await db.emailLog.where("memberId").equals(target!.memberId).toArray();
    const waEntry = log.find((e) => e.channel === "whatsapp");
    expect(waEntry).toBeDefined();
    expect(waEntry!.status).toBe("opened");
    expect(waEntry!.detail).toBe(`WhatsApp opened by ${deskBandra.name}`);

    const audits = (await db.auditEvents.where("tenantId").equals(deskBandra.tenantId!).toArray()).filter(
      (a) => a.memberId === target!.memberId,
    );
    expect(audits.some((a) => a.reason === `WhatsApp opened by ${deskBandra.name}`)).toBe(true);
  });

  it("uses the chosen member's name when two members share a phone number", async () => {
    const members = await db.members.where("tenantId").equals(owner.tenantId!).toArray();
    const byPhone = new Map<string, typeof members>();
    for (const m of members) {
      const list = byPhone.get(m.phone) ?? [];
      list.push(m);
      byPhone.set(m.phone, list);
    }
    const shared = [...byPhone.values()].find((list) => list.length >= 2);
    expect(shared).toBeDefined();
    const [first, second] = shared!;

    const resA = await openWhatsApp(owner, { kind: "renewal_reminder", memberId: first!.id });
    const resB = await openWhatsApp(owner, { kind: "renewal_reminder", memberId: second!.id });
    expect(resA.text).toContain(first!.name);
    expect(resB.text).toContain(second!.name);
  });

  it("builds a wa.me link for a booking confirmation", async () => {
    const bookings = await db.bookings.where("tenantId").equals(owner.tenantId!).toArray();
    const b = bookings.find((x) => x.status === "booked");
    expect(b).toBeDefined();

    const res = await openWhatsApp(owner, { kind: "booking_confirmed", bookingId: b!.id });
    expect(res.url).toMatch(/^https:\/\/wa\.me\/91\d{10}\?text=/);
  });

  it("enforces branch scope for branch managers and forbids members", async () => {
    const members = await db.members.where("tenantId").equals(owner.tenantId!).toArray();
    const otherBranchMember = members.find((m) => !bmBandra.branchIds.includes(m.homeBranchId));
    expect(otherBranchMember).toBeDefined();

    expect((await err(openWhatsApp(bmBandra, { kind: "renewal_reminder", memberId: otherBranchMember!.id }))).code).toBe("not_found");
    expect((await err(openWhatsApp(memberSession, { kind: "renewal_reminder", memberId: memberSession.memberId! }))).code).toBe("forbidden");
  });

  it("rejects members without a valid phone number", async () => {
    const members = await db.members.where("tenantId").equals(deskBandra.tenantId!).toArray();
    const m = members.find((x) => deskBandra.branchIds.includes(x.homeBranchId))!;
    await db.members.update(m.id, { phone: "123" });

    expect((await err(openWhatsApp(deskBandra, { kind: "renewal_reminder", memberId: m.id }))).code).toBe("invalid");
  });
});
