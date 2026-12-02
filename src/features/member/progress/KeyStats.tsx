import type { ProgressData } from "@/api";
import { formatValue } from "@/design/charts/scale";
import { completionTotals, pointsFor, summarize } from "@/domain/progress";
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
          <div
            key={t.label}
            className="relative flex flex-col justify-between border-b border-r border-w-border p-4 transition-colors hover:bg-w-surface-alt/40 sm:p-5 [&:nth-child(2n)]:border-r-0 md:[&:nth-child(2n)]:border-r md:[&:nth-child(4n)]:border-r-0 [&:nth-last-child(-n+2)]:border-b-0 md:border-b-0"
          >
            <span aria-hidden="true" className={`absolute inset-x-4 top-0 h-[3px] rounded-b-full ${ACCENTS[idx]}`} />
            <dt className="pt-1 text-xs font-semibold tracking-wide text-w-muted">{t.label}</dt>
            <dd className="mt-2 font-display text-[2.2rem] font-extrabold leading-none text-w-ink tabular sm:text-[2.6rem]">
              {t.value}
              {t.unit && <span className="ml-1 font-sans text-sm font-semibold text-w-muted">{t.unit}</span>}
            </dd>
            <dd className="mt-2 text-xs font-medium text-w-muted">{t.note}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
