/**
 * Which one card leads the member’s Home (PRODUCT_PLAN 6.1). One “do this now” card, chosen by priority:
 *
 *   membership   the membership blocks training (frozen, ended, canceled, unpaid, not started), an invoice is overdue, or it ends in 3 days or less.
 *                Ending in 4 to 14 days is a banner above the hero instead (see endingSoonBanner); the workout stays the hero.
 *   workout      a workout is planned for today and not finished (including one started and saved as a draft)
 *   booking_soon a booked session starts within 3 hours, or is on now
 *   workout_done today’s workout is finished (completed, partly done or skipped)
 *   no_plan      the trainer hasn’t published a plan yet
 *   rest         a rest day
 *
 * Two cases come later and slot in at the top: “checked in now” when check-out exists, and the starter workout for a member with no plan.
 * Pure: the screen gives it the facts and draws the card it names.
 */
export type HeroKind = "membership" | "workout" | "booking_soon" | "workout_done" | "no_plan" | "rest";

export const BOOKING_SOON_HOURS = 3;
export const ENDS_BLOCKS_DAYS = 3;
export const ENDING_BANNER_DAYS = 14;

export interface HeroFacts {
  /** The membership’s status today, or null when there is none. */
  membershipStatus: "active" | "frozen" | "expired" | "canceled" | "pending" | "scheduled" | null;
  plan: { state: "no_plan" } | { state: "rest" } | { state: "workout"; logStatus?: "draft" | "completed" | "partial" | "skipped" };
  /** The next booked session, when there is one. */
  nextBooking?: { startsAt: string; endsAt: string };
  /** Whole days until the membership ends (0 = today), when it has an end date. */
  daysLeft?: number;
  /** An invoice is past its due date. */
  overdue?: boolean;
  nowIso: string;
}

/** A membership that is still active but ends in 4 to 14 days: a banner with Renew, not the hero. */
export function endingSoonBanner(f: Pick<HeroFacts, "membershipStatus" | "daysLeft">): boolean {
  return f.membershipStatus === "active" && f.daysLeft !== undefined && f.daysLeft > ENDS_BLOCKS_DAYS && f.daysLeft <= ENDING_BANNER_DAYS;
}

const HOUR_MS = 3_600_000;

/** True when the session starts within the next 3 hours, or has started and not yet ended. */
export function bookingIsSoon(b: { startsAt: string; endsAt: string }, nowIso: string): boolean {
  const now = Date.parse(nowIso);
  return Date.parse(b.endsAt) > now && Date.parse(b.startsAt) - now <= BOOKING_SOON_HOURS * HOUR_MS;
}

export function homeHero(f: HeroFacts): HeroKind {
  if (f.membershipStatus !== "active" || f.overdue || (f.daysLeft !== undefined && f.daysLeft >= 0 && f.daysLeft <= ENDS_BLOCKS_DAYS)) return "membership";
  const workout = f.plan.state === "workout" ? f.plan : undefined;
  const finished = workout?.logStatus === "completed" || workout?.logStatus === "partial" || workout?.logStatus === "skipped";
  if (workout && !finished) return "workout";
  if (f.nextBooking && bookingIsSoon(f.nextBooking, f.nowIso)) return "booking_soon";
  if (workout) return "workout_done";
  return f.plan.state === "no_plan" ? "no_plan" : "rest";
}
