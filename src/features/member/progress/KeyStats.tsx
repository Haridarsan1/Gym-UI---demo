import type { ProgressData } from "@/api";
import { formatValue } from "@/design/charts/scale";
import { Stat } from "@/design/Stat";
import { daysBetween } from "@/domain/dates";
import { completionTotals, pointsFor, summarize } from "@/domain/progress";
import { previousPeriod, trend, trendPoints, type Trend } from "@/domain/trend";
import type { Range } from "@/features/member/progress/Charts";

const ACCENTS = [
  "bg-w-accent",
  "bg-w-sage",
  "bg-w-lavender",
  "bg-w-champagne",
] as const;

/** The four figures that say how things are going, before any chart. Each follows the date range; a missing figure is “–”. */
export function KeyStats({ data, range }: { data: ProgressData; range: Range }) {
  const weight = summarize(pointsFor(data.measurements, "weight", range.from, range.to));
  const done = completionTotals(data.completion.slice(range.firstWeek));
  const visits = data.attendance.slice(range.firstWeek).filter((v): v is number => v !== null);
  const average = visits.length ? Math.round((visits.reduce((n, v) => n + v, 0) / visits.length) * 10) / 10 : null;
  const records = data.records.filter((r) => r.date >= range.from);
  const exercises = new Set(records.map((r) => r.exerciseId)).size;
  // The period of the same length just before this one. With less history than that there is nothing real to compare with, so no trend.
  const weeksIn = data.completion.length - range.firstWeek;
  const priorStart = range.firstWeek - weeksIn;
  const prior = priorStart >= 0 && weeksIn > 0;
  const before = previousPeriod(range.from, range.to);
  const doneBefore = prior ? completionTotals(data.completion.slice(priorStart, range.firstWeek)) : null;
  const visitsBefore = prior ? data.attendance.slice(priorStart, range.firstWeek).filter((v): v is number => v !== null) : [];
  const averageBefore = visitsBefore.length ? visitsBefore.reduce((n, v) => n + v, 0) / visitsBefore.length : null;
  const weightBefore = summarize(pointsFor(data.measurements, "weight", before.from, before.to));
  const trends: Array<Trend | null> = [
    // No weight direction is good for everyone (it depends on the goal), so the arrow is neutral.
    weight && weightBefore ? trend(weight.latest.value, weightBefore.latest.value, "neither") : null,
    done.completionRate !== null && doneBefore?.completionRate != null ? trendPoints(Math.round(done.completionRate * 100), Math.round(doneBefore.completionRate * 100)) : null,
    average !== null ? trend(average, averageBefore) : null,
    null,
  ];
  const days = daysBetween(range.from, range.to) + 1;
  const tiles: Array<{ label: string; value: string; unit?: string; note: string }> = [
    {
      label: "Weight",
      value: weight ? formatValue(weight.latest.value, 1) : "–",
      unit: weight ? "kg" : undefined,
      note: weight ? (weight.change === 0 || weight.count === 1 ? "No change in this range" : `${weight.change < 0 ? "Down" : "Up"} ${formatValue(Math.abs(weight.change), 1)} kg in this range`) : "No entries in this range",
    },
    { label: "Workouts completed", value: done.completionRate === null ? "–" : `${Math.round(done.completionRate * 100)}`, unit: done.completionRate === null ? undefined : "%", note: done.scheduled ? `${done.completed} of ${done.scheduled} scheduled` : "None scheduled yet" },
    { label: "Visits", value: average === null ? "–" : formatValue(average, 1), unit: average === null ? undefined : "a week", note: average === null ? "No visits counted" : "On average" },
    { label: "Personal records", value: String(records.length), note: records.length ? `Across ${exercises} ${exercises === 1 ? "exercise" : "exercises"}` : "None set in this range" },
  ];
  return (
    <section aria-label="Key stats">
      <dl className="grid grid-cols-2 overflow-hidden rounded-[1.25rem] border border-w-border bg-w-surface shadow-sm md:grid-cols-4">
        {tiles.map((t, idx) => (
          <Stat
            key={t.label}
            bare
            label={t.label}
            value={t.value}
            unit={t.unit}
            note={t.note}
            trend={trends[idx]}
            days={days}
            valueClassName="mt-2 text-[2.2rem] leading-none text-w-ink sm:text-[2.6rem]"
            className="relative flex flex-col justify-between border-b border-r border-w-border p-4 transition-colors hover:bg-w-surface-alt/40 sm:p-5 [&:nth-child(2n)]:border-r-0 md:[&:nth-child(2n)]:border-r md:[&:nth-child(4n)]:border-r-0 [&:nth-last-child(-n+2)]:border-b-0 md:border-b-0"
          >
            <span aria-hidden="true" className={`absolute inset-x-4 top-0 h-[3px] rounded-b-full ${ACCENTS[idx]}`} />
          </Stat>
        ))}
      </dl>
    </section>
  );
}
