import { formatDate, formatRupees } from "@/lib/when";

export type WhatsAppTemplateId = "payment_reminder" | "renewal_reminder" | "booking_confirmed";
export type WhatsAppVarKey = "name" | "plan" | "ends_on" | "amount" | "link" | "branch" | "gym";

export const WHATSAPP_VAR_ABOUT: Record<WhatsAppVarKey, string> = {
  name: "Member’s full or first name",
  plan: "Membership plan name",
  ends_on: "End or session date (e.g. 16 Dec 2026)",
  amount: "Formatted ₹ amount (e.g. ₹2,950)",
  link: "In-app or payment link",
  branch: "Branch name",
  gym: "Gym name",
};

export interface WhatsAppTemplateDef {
  id: WhatsAppTemplateId;
  title: string;
  about: string;
  placeholders: WhatsAppVarKey[];
  body: string;
}

export const WHATSAPP_TEMPLATES: WhatsAppTemplateDef[] = [
  {
    id: "payment_reminder",
    title: "Dues reminder",
    about: "Opened from Desk → Dues for an overdue invoice.",
    placeholders: ["name", "amount", "gym", "branch", "link"],
    body: "Hi {name}, your payment of {amount} is due at {gym} ({branch}). View and pay here: {link}",
  },
  {
    id: "renewal_reminder",
    title: "Renewal reminder",
    about: "Opened from a member’s profile when their membership ends soon (10, 3, or 0 days).",
    placeholders: ["name", "plan", "ends_on", "gym", "link"],
    body: "Hi {name}, your {plan} membership at {gym} ends on {ends_on}. Renew here: {link}",
  },
  {
    id: "booking_confirmed",
    title: "Booking confirmation",
    about: "Opened from Desk → Bookings after confirming a personal training session.",
    placeholders: ["name", "gym", "branch", "ends_on", "link"],
    body: "Hi {name}, your session at {gym} ({branch}) is confirmed for {ends_on}. Details: {link}",
  },
];

export const whatsappTemplateDef = (id: string): WhatsAppTemplateDef | undefined =>
  WHATSAPP_TEMPLATES.find((t) => t.id === id);

export const WHATSAPP_SAMPLE: Record<WhatsAppVarKey, string> = {
  name: "Priya",
  plan: "Monthly Unlimited",
  ends_on: "16 Dec 2026",
  amount: formatRupees(295_000),
  link: "https://app.ember.example/m/membership",
  branch: "Andheri West",
  gym: "Pulse Fitness",
};

export interface WhatsAppTemplateVars {
  name?: string;
  plan?: string;
  ends_on?: string;
  amount?: number | string;
  link?: string;
  branch?: string;
  gym?: string;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function formatVar(key: WhatsAppVarKey, raw: number | string | undefined): string | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (key === "amount" && typeof raw === "number") return formatRupees(raw);
  const str = String(raw).trim();
  if (!str) return undefined;
  if (key === "ends_on" && ISO_DAY.test(str)) return formatDate(str);
  return str;
}

/**
 * Normalise an Indian mobile number (+91, 0 prefix, spaces, dashes) to `91XXXXXXXXXX`,
 * or return `null` when the number is not a valid 10-digit Indian mobile number.
 */
export function normalizeIndianPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0") && /^[6-9]/.test(digits.slice(1))) return `91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith("91") && /^[6-9]/.test(digits.slice(2))) return digits;
  return null;
}

/**
 * Build a `https://wa.me/91XXXXXXXXXX?text=<encoded>` link, or `null` if the phone number is invalid.
 */
export function whatsappLink(phone: string | null | undefined, text: string): string | null {
  const normalized = normalizeIndianPhone(phone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

const PLACEHOLDER_RE = /\{([a-zA-Z0-9_]+)\}/g;

/**
 * Fill `{name}`, `{plan}`, `{ends_on}`, `{amount}`, `{link}`, `{branch}`, `{gym}` in `text`.
 * Any missing or unknown variable returns an error instead of leaving raw `{plan}` tokens in the message.
 */
export function fillTemplate(
  text: string,
  vars: WhatsAppTemplateVars,
): { ok: true; text: string } | { ok: false; missing: string[]; error: string } {
  const missing: string[] = [];
  const unknown: string[] = [];
  const rendered = text.replace(PLACEHOLDER_RE, (_full, key: string) => {
    if (!(key in WHATSAPP_VAR_ABOUT)) {
      if (!unknown.includes(key)) unknown.push(key);
      return "";
    }
    const k = key as WhatsAppVarKey;
    const val = formatVar(k, vars[k]);
    if (!val) {
      if (!missing.includes(k)) missing.push(k);
      return "";
    }
    return val;
  });

  if (unknown.length > 0) {
    return {
      ok: false,
      missing: unknown,
      error: `Unknown placeholder${unknown.length > 1 ? "s" : ""}: ${unknown.map((k) => `{${k}}`).join(", ")}.`,
    };
  }
  if (missing.length > 0) {
    return {
      ok: false,
      missing,
      error: `Missing value for ${missing.map((k) => `{${k}}`).join(", ")}.`,
    };
  }
  return { ok: true, text: rendered };
}

export const MAX_WHATSAPP_CHARS = 1000;

export function validateWhatsAppTemplate(body: string): string | null {
  const trimmed = body.trim();
  if (trimmed.length < 5) return "Write the message first.";
  if (trimmed.length > MAX_WHATSAPP_CHARS) return `Keep WhatsApp messages under ${MAX_WHATSAPP_CHARS} characters.`;
  const res = fillTemplate(trimmed, WHATSAPP_SAMPLE);
  if (!res.ok) return res.error;
  return null;
}

export function whatsappWordingFor(
  tenant: { whatsappTemplates?: Record<string, { body: string }> } | undefined,
  id: WhatsAppTemplateId,
): { body: string; custom: boolean } {
  const def = whatsappTemplateDef(id)!;
  const customBody = tenant?.whatsappTemplates?.[id]?.body;
  return customBody ? { body: customBody, custom: true } : { body: def.body, custom: false };
}
