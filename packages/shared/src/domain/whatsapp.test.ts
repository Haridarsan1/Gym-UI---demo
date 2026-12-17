import { describe, expect, it } from "vitest";
import { fillTemplate, normalizeIndianPhone, validateWhatsAppTemplate, whatsappLink } from "@/domain/whatsapp";

describe("normalizeIndianPhone and whatsappLink", () => {
  it("normalises 10-digit, +91, 0-prefix, and spaced/dashed Indian numbers to 91XXXXXXXXXX", () => {
    expect(normalizeIndianPhone("9820012345")).toBe("919820012345");
    expect(normalizeIndianPhone("+91 98200 12345")).toBe("919820012345");
    expect(normalizeIndianPhone("098200-12345")).toBe("919820012345");
    expect(normalizeIndianPhone("91 9820012345")).toBe("919820012345");
  });

  it("returns null for invalid phone numbers", () => {
    expect(normalizeIndianPhone("")).toBeNull();
    expect(normalizeIndianPhone(null)).toBeNull();
    expect(normalizeIndianPhone(undefined)).toBeNull();
    expect(normalizeIndianPhone("12345")).toBeNull();
    expect(normalizeIndianPhone("1234567890")).toBeNull(); // doesn't start with 6-9
    expect(normalizeIndianPhone("+1 415 555 2671")).toBeNull(); // non-Indian
    expect(normalizeIndianPhone("9820012345678")).toBeNull();
  });

  it("builds a properly URL-encoded wa.me link or null when phone is invalid", () => {
    const url = whatsappLink("+91 98200 12345", "Hi Priya, ₹2,950 is due!");
    expect(url).toBe("https://wa.me/919820012345?text=Hi%20Priya%2C%20%E2%82%B92%2C950%20is%20due!");
    expect(whatsappLink("not-a-phone", "Hello")).toBeNull();
  });
});

describe("fillTemplate", () => {
  it("fills all supported placeholders and formats ₹ amounts and ISO dates", () => {
    const res = fillTemplate(
      "Hi {name}, your {plan} at {gym} ({branch}) ends {ends_on}. Due: {amount}. {link}",
      {
        name: "Arjun",
        plan: "Quarterly",
        gym: "Pulse Fitness",
        branch: "Andheri West",
        ends_on: "2026-12-16",
        amount: 7_965_000,
        link: "https://app.ember.example/m",
      },
    );
    expect(res).toEqual({
      ok: true,
      text: "Hi Arjun, your Quarterly at Pulse Fitness (Andheri West) ends 16 Dec 2026. Due: ₹79,650. https://app.ember.example/m",
    });
  });

  it("returns an error when a variable is missing and never leaves raw {plan}", () => {
    const res = fillTemplate("Hi {name}, your {plan} ends on {ends_on}.", {
      name: "Arjun",
      ends_on: "2026-12-16",
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.missing).toEqual(["plan"]);
      expect(res.error).toContain("{plan}");
    }
  });

  it("returns an error for unknown placeholders", () => {
    const res = fillTemplate("Hi {name}, {foo}", { name: "Arjun" });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.missing).toEqual(["foo"]);
    }
  });

  it("validates WhatsApp template wording", () => {
    expect(validateWhatsAppTemplate("Hi {name}, your {plan} ends {ends_on}.")).toBeNull();
    expect(validateWhatsAppTemplate("Hi")).toMatch(/Write the message/);
    expect(validateWhatsAppTemplate("Hi {unknown}")).toMatch(/Unknown placeholder/);
  });
});
