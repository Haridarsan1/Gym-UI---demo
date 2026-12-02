import { describe, expect, it } from "vitest";
import { istDateOf, istDayRange } from "@/domain/dates";

describe("istDayRange", () => {
  it("is India midnight to India midnight", () => {
    expect(istDayRange("2026-11-17")).toEqual({ from: "2026-11-16T18:30:00.000Z", to: "2026-11-17T18:30:00.000Z" });
  });

  it("selects exactly the instants istDateOf puts on that date, at both edges and across a month and a year end", () => {
    for (const date of ["2026-11-17", "2026-11-30", "2026-12-31", "2028-02-29"]) {
      const { from, to } = istDayRange(date);
      const inRange = (iso: string) => Date.parse(iso) >= Date.parse(from) && Date.parse(iso) < Date.parse(to);
      for (const delta of [-1, 0, 1, 12 * 3600_000, 24 * 3600_000 - 1, 24 * 3600_000]) {
        const iso = new Date(Date.parse(from) + delta).toISOString();
        expect(inRange(iso), `${date} ${iso}`).toBe(istDateOf(iso) === date);
      }
    }
  });
});
