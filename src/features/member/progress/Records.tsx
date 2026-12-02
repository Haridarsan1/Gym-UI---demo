import { useState } from "react";
import { ArrowUpRight, Trophy, X } from "lucide-react";
import type { ProgressData } from "@/api";
import { Button3D } from "@/design/Button3D";
import { LineChart } from "@/design/charts/Charts";
import { formatValue } from "@/design/charts/scale";
import { Sheet } from "@/design/Sheet";
import { formatDate, formatDayMonth } from "@/lib/when";

type Rec = ProgressData["records"][number];

const SHELF = 6;

/** The trophy shelf: personal records, newest first. Each opens that exercise’s history of records. */
export function RecordsShelf({ data }: { data: ProgressData }) {
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  // One tile for each exercise: its current record, newest first. Opening it shows every record that exercise has had.
  const tiles = data.records.filter((r, i) => data.records.findIndex((x) => x.exerciseId === r.exerciseId) === i);
  const counts = new Map<string, number>();
  for (const r of data.records) counts.set(r.exerciseId, (counts.get(r.exerciseId) ?? 0) + 1);
  const shown = all ? tiles : tiles.slice(0, SHELF);
  return (
    <section aria-labelledby="records-title" className="w-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="records-title" className="text-lg font-bold tracking-tight text-w-ink">Personal records</h2>
          <p className="mt-0.5 text-sm text-w-muted">Your heaviest lift in each exercise, newest first. Tap one for its history.</p>
        </div>
        {tiles.length > 0 && (
          <span className="shrink-0 rounded-full bg-w-champagne-soft px-3 py-1 text-xs font-bold text-w-champagne-fg">
            {data.records.length} {data.records.length === 1 ? "PR" : "PRs"}
          </span>
        )}
      </div>
      {data.records.length === 0 ? (
        <p className="mt-4 rounded-xl border border-w-border bg-w-surface-alt px-4 py-4 text-[0.95rem] text-w-muted">Your first record appears when you lift more than before in an exercise you have already logged. Keep logging your sets.</p>
      ) : (
        <>
          <ul className="mt-4 grid grid-cols-2 gap-3">
            {shown.map((r, i) => {
              const gain = Math.round((r.loadKg - r.previousKg) * 10) / 10;
              return (
                <li key={`${r.exerciseId}-${r.date}-${i}`}>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setOpen(r.exerciseId)}
                    className="group flex h-full min-h-[8.5rem] w-full flex-col items-start rounded-2xl border border-w-border bg-gradient-to-br from-w-champagne-soft/45 via-w-surface-alt/60 to-w-surface-alt p-3.5 text-left transition-all hover:border-w-accent hover:shadow-sm active:translate-y-px"
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-w-champagne-soft text-w-champagne-fg">
                      <Trophy className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="mt-2.5 text-sm font-bold leading-tight text-w-ink group-hover:text-w-accent-fg">{r.name}</span>
                    <span className="mt-auto flex items-baseline gap-2 pt-2">
                      <span className="font-display text-[2rem] font-extrabold leading-none text-w-ink tabular">
                        {formatValue(r.loadKg, 1)} <span className="font-sans text-xs font-semibold text-w-muted">kg</span>
                      </span>
                      {gain > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-w-sage-soft px-2 py-0.5 text-[0.7rem] font-bold text-w-sage-fg">
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />+{formatValue(gain, 1)} kg
                        </span>
                      )}
                    </span>
                    <span className="mt-1 text-xs text-w-muted">{formatDayMonth(r.date)}, up from {formatValue(r.previousKg, 1)} kg</span>
                    <span className="mt-0.5 text-xs font-semibold text-w-accent-fg">{counts.get(r.exerciseId)} {counts.get(r.exerciseId) === 1 ? "record" : "records"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {tiles.length > SHELF && (
            <button type="button" onClick={() => setAll(!all)} className="mt-3 min-h-[2.75rem] font-semibold text-w-ink underline underline-offset-4">
              {all ? "Show fewer" : `Show all ${tiles.length} exercises`}
            </button>
          )}
        </>
      )}
      <RecordHistory data={data} exerciseId={open} onClose={() => setOpen(null)} />
    </section>
  );
}

function RecordHistory({ data, exerciseId, onClose }: { data: ProgressData; exerciseId: string | null; onClose: () => void }) {
  const records: Rec[] = exerciseId ? data.records.filter((r) => r.exerciseId === exerciseId) : [];
  const series = exerciseId ? data.strength.find((s) => s.exerciseId === exerciseId) : undefined;
  const name = records[0]?.name ?? "Records";
  return (
    <Sheet open={exerciseId !== null} onClose={onClose} label="Record history" className="p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-w-muted">Record history</p>
          <h2 className="text-2xl font-bold tracking-tight text-w-ink">{name}</h2>
          <p className="text-sm text-w-muted">{records.length} {records.length === 1 ? "record" : "records"}, newest first</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-w-muted hover:bg-w-surface-alt" data-autofocus>
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      {series && series.points.length > 1 && (
        <div className="mt-2">
          <p className="text-sm text-w-muted">The heaviest set in each workout.</p>
          <LineChart label={`${name}, best set`} unit="kg" points={series.points} from={series.points[0]!.date} to={series.points.at(-1)!.date} maxGapDays={28} />
        </div>
      )}
      <ol className="mt-3 space-y-2" aria-label="Records for this exercise">
        {records.map((r) => (
          <li key={r.date} className="flex items-center justify-between gap-3 rounded-xl border border-w-border bg-w-surface-alt px-4 py-3">
            <span>
              <span className="font-display text-2xl font-extrabold text-w-ink">{formatValue(r.loadKg, 1)} kg</span>
              <span className="block text-sm text-w-muted">Up from {formatValue(r.previousKg, 1)} kg</span>
            </span>
            <span className="text-sm text-w-muted">{formatDate(r.date)}</span>
          </li>
        ))}
      </ol>
      <Button3D variant="white" className="mt-4 w-full" onClick={onClose}>Close</Button3D>
    </Sheet>
  );
}
