import { describe, expect, it } from "vitest";
import { exerciseGroup, groupCounts } from "@/domain/exerciseGroups";

describe("exercise groups", () => {
  it("folds the library’s categories into four groups", () => {
    expect(["strength", "core", "cardio", "conditioning", "mobility", "warmup", "class"].map(exerciseGroup)).toEqual(["strength", "strength", "cardio", "cardio", "mobility", "mobility", "class"]);
    expect(exerciseGroup("something new")).toBe("strength");
  });
  it("counts the groups that have exercises, in a fixed order", () => {
    expect(groupCounts(["warmup", "core", "strength", "cardio", "mobility", "strength"])).toEqual([
      { group: "strength", count: 3 }, { group: "cardio", count: 1 }, { group: "mobility", count: 2 },
    ]);
    expect(groupCounts([])).toEqual([]);
  });
});
