import { describe, expect, it } from "vitest";
import { describeTrend, previousPeriod, trend, trendPoints } from "@/domain/trend";

describe("previousPeriod", () => {
  it("is the same number of days, ending the day before", () => {
    expect(previousPeriod("2026-11-04", "2026-12-03")).toEqual({ from: "2026-10-05", to: "2026-11-03" });
    expect(previousPeriod("2026-12-03", "2026-12-03")).toEqual({ from: "2026-12-02", to: "2026-12-02" });
  });
  it("crosses a year", () => {
    expect(previousPeriod("2027-01-01", "2027-01-07")).toEqual({ from: "2026-12-25", to: "2026-12-31" });
  });
});

describe("trend", () => {
  it("is the percentage change, rounded", () => {
    expect(trend(112, 100)).toEqual({ direction: "up", amount: 12, unit: "%", tone: "good" });
    expect(trend(75, 100)).toEqual({ direction: "down", amount: 25, unit: "%", tone: "bad" });
  });
  it("is good or bad by which way is better for the metric", () => {
    expect(trend(120, 100, "down")?.tone).toBe("bad");
    expect(trend(80, 100, "down")?.tone).toBe("good");
    expect(trend(80, 100, "neither")?.tone).toBe("neutral");
  });
  it("says no change when it rounds to nothing", () => {
    expect(trend(100.2, 100)).toEqual({ direction: "flat", amount: 0, unit: "%", tone: "neutral" });
  });
  it("makes no trend without two real numbers, and never divides by zero", () => {
    expect(trend(5, 0)).toBeNull();
    expect(trend(5, null)).toBeNull();
    expect(trend(undefined, 5)).toBeNull();
    expect(trend(Number.NaN, 5)).toBeNull();
    expect(trend(0, 100)).toEqual({ direction: "down", amount: 100, unit: "%", tone: "bad" });
  });
});

describe("trendPoints", () => {
  it("is the move in percentage points, and zero as a previous rate is a real number", () => {
    expect(trendPoints(68, 64)).toEqual({ direction: "up", amount: 4, unit: "pts", tone: "good" });
    expect(trendPoints(50, 0)).toEqual({ direction: "up", amount: 50, unit: "pts", tone: "good" });
    expect(trendPoints(null, 60)).toBeNull();
  });
});

describe("describeTrend", () => {
  it("reads as a sentence", () => {
    expect(describeTrend(trend(112, 100)!, 30)).toBe("up 12% on the previous 30 days");
    expect(describeTrend(trendPoints(61, 64)!)).toBe("down 3 points on the previous period");
    expect(describeTrend(trendPoints(64, 64)!, 7)).toBe("no change on the previous 7 days");
  });
});
