import { describe, expect, it } from "vitest";
import { bookingIsSoon, endingSoonBanner, homeHero, type HeroFacts } from "@/domain/homeHero";

const NOW = "2026-11-17T06:30:00.000Z";
const at = (hours: number, length = 1) => ({ startsAt: new Date(Date.parse(NOW) + hours * 3_600_000).toISOString(), endsAt: new Date(Date.parse(NOW) + (hours + length) * 3_600_000).toISOString() });
const facts = (over: Partial<HeroFacts> = {}): HeroFacts => ({ membershipStatus: "active", plan: { state: "rest" }, nowIso: NOW, ...over });

describe("bookingIsSoon", () => {
  it("is true from three hours before the start until the end", () => {
    expect(bookingIsSoon(at(3), NOW)).toBe(true);
    expect(bookingIsSoon(at(3.01), NOW)).toBe(false);
    expect(bookingIsSoon(at(-0.5), NOW)).toBe(true);
    expect(bookingIsSoon(at(-1.5), NOW)).toBe(false);
  });
});

describe("homeHero priority", () => {
  it("puts a membership that can’t be used first, whatever else is planned", () => {
    for (const status of ["frozen", "expired", "canceled", "pending", "scheduled", null] as const) {
      expect(homeHero(facts({ membershipStatus: status, plan: { state: "workout" }, nextBooking: at(1) }))).toBe("membership");
    }
  });
  it("shows today’s workout before a booking, and also a workout that was started", () => {
    expect(homeHero(facts({ plan: { state: "workout" }, nextBooking: at(1) }))).toBe("workout");
    expect(homeHero(facts({ plan: { state: "workout", logStatus: "draft" } }))).toBe("workout");
  });
  it("shows a booking within three hours when no workout is waiting", () => {
    expect(homeHero(facts({ nextBooking: at(2) }))).toBe("booking_soon");
    expect(homeHero(facts({ plan: { state: "workout", logStatus: "completed" }, nextBooking: at(2) }))).toBe("booking_soon");
    expect(homeHero(facts({ plan: { state: "no_plan" }, nextBooking: at(2) }))).toBe("booking_soon");
  });
  it("ignores a booking that is further off", () => {
    expect(homeHero(facts({ nextBooking: at(5) }))).toBe("rest");
  });
  it("says a finished workout is done, whether it was completed, partly done or skipped", () => {
    for (const logStatus of ["completed", "partial", "skipped"] as const) expect(homeHero(facts({ plan: { state: "workout", logStatus } }))).toBe("workout_done");
  });
  it("falls back to no plan, then a rest day", () => {
    expect(homeHero(facts({ plan: { state: "no_plan" } }))).toBe("no_plan");
    expect(homeHero(facts({ plan: { state: "rest" } }))).toBe("rest");
  });
  it("takes the hero for an overdue invoice and for a membership ending in 3 days or less", () => {
    expect(homeHero(facts({ plan: { state: "workout" }, overdue: true }))).toBe("membership");
    expect(homeHero(facts({ plan: { state: "workout" }, daysLeft: 3 }))).toBe("membership");
    expect(homeHero(facts({ plan: { state: "workout" }, daysLeft: 0 }))).toBe("membership");
  });
  it("leaves the workout as the hero when the membership ends in 4 to 14 days, and shows a banner", () => {
    for (const daysLeft of [4, 14]) {
      expect(homeHero(facts({ plan: { state: "workout" }, daysLeft }))).toBe("workout");
      expect(endingSoonBanner({ membershipStatus: "active", daysLeft })).toBe(true);
    }
    expect(endingSoonBanner({ membershipStatus: "active", daysLeft: 3 })).toBe(false);
    expect(endingSoonBanner({ membershipStatus: "active", daysLeft: 15 })).toBe(false);
    expect(endingSoonBanner({ membershipStatus: "frozen", daysLeft: 8 })).toBe(false);
    expect(endingSoonBanner({ membershipStatus: "active" })).toBe(false);
  });
});
