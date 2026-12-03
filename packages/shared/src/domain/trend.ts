import { addDays, daysBetween } from "@/domain/dates";

/**
 * Trends on key numbers (PRODUCT_PLAN 4.6): how a number moved against the previous period of the same length.
 * A trend is only made from two real numbers. With no previous number (or nothing to divide by) there is no trend, never 0%.
 */

/** The period of equal length that ends the day before `from`. Both ends are included, as everywhere in reports. */
export function previousPeriod(from: string, to: string): { from: string; to: string } {
  const days = daysBetween(from, to) + 1;
  return { from: addDays(from, -days), to: addDays(from, -1) };
}

export type Direction = "up" | "down" | "flat";
/** `good` and `bad` depend on the metric: dues going up is bad. `neutral` is for numbers with no good direction. */
export type Tone = "good" | "bad" | "neutral";

export interface Trend {
  direction: Direction;
  /** Whole number, always positive: the size of the move. */
  amount: number;
  unit: "%" | "pts";
  tone: Tone;
}

/** Which way is good for this number. */
export type Better = "up" | "down" | "neither";

function build(delta: number, amount: number, unit: Trend["unit"], better: Better): Trend {
  const direction: Direction = amount === 0 ? "flat" : delta > 0 ? "up" : "down";
  const tone: Tone = direction === "flat" || better === "neither" ? "neutral" : direction === better ? "good" : "bad";
  return { direction, amount, unit, tone };
}

const real = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n);

/** Percentage change from the previous number to the current one. No trend when either is missing or the previous is zero. */
export function trend(current: number | null | undefined, previous: number | null | undefined, better: Better = "up"): Trend | null {
  if (!real(current) || !real(previous) || previous === 0) return null;
  const delta = current - previous;
  return build(delta, Math.round(Math.abs(delta / previous) * 100), "%", better);
}

/** For numbers that are already percentages (a renewal rate): the move in percentage points. */
export function trendPoints(current: number | null | undefined, previous: number | null | undefined, better: Better = "up"): Trend | null {
  if (!real(current) || !real(previous)) return null;
  const delta = current - previous;
  return build(delta, Math.round(Math.abs(delta)), "pts", better);
}

/** “up 12% on the previous 30 days”, for screen readers and tooltips. */
export function describeTrend(t: Trend, days?: number): string {
  const size = `${t.amount}${t.unit === "%" ? "%" : t.amount === 1 ? " point" : " points"}`;
  const period = days ? `the previous ${days} days` : "the previous period";
  if (t.direction === "flat") return `no change on ${period}`;
  return `${t.direction} ${size} on ${period}`;
}
