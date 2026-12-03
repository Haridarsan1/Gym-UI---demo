/**
 * The four kinds of exercise a member sees: strength, cardio, mobility and class. The library has finer categories
 * (core, conditioning, warm-up), which are folded into these so the same four chips and colours are used everywhere.
 * “Class” is for group classes; no exercise is in it yet.
 */
export type ExerciseGroup = "strength" | "cardio" | "mobility" | "class";

export const EXERCISE_GROUPS: ExerciseGroup[] = ["strength", "cardio", "mobility", "class"];

export const GROUP_WORDS: Record<ExerciseGroup, string> = { strength: "Strength", cardio: "Cardio", mobility: "Mobility", class: "Class" };

const OF: Record<string, ExerciseGroup> = { strength: "strength", core: "strength", cardio: "cardio", conditioning: "cardio", mobility: "mobility", warmup: "mobility", class: "class" };

/** The group a library category belongs to. An unknown category counts as strength. */
export function exerciseGroup(category: string): ExerciseGroup {
  return OF[category] ?? "strength";
}

/** How many exercises are in each group, for groups with at least one. */
export function groupCounts(categories: string[]): Array<{ group: ExerciseGroup; count: number }> {
  const n = new Map<ExerciseGroup, number>();
  for (const c of categories) n.set(exerciseGroup(c), (n.get(exerciseGroup(c)) ?? 0) + 1);
  return EXERCISE_GROUPS.filter((g) => n.has(g)).map((group) => ({ group, count: n.get(group)! }));
}
