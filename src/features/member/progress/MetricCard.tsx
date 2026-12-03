import type { ReactNode } from "react";
import { formatValue } from "@/design/charts/scale";
import { InfoTip } from "@/design/InfoTip";
import type { Point } from "@/domain/progress";
import { formatDayMonth } from "@/lib/when";

/** Baseline, latest and change for a series. With nothing in the range every figure is “–” and the card says so. */
export function Stats({ baseline, latest, change, unit, decimals = 1 }: { baseline?: Point; latest?: Point; change?: number; unit: string; decimals?: number }) {
  const sign = change === undefined ? "" : change > 0 ? "+" : change < 0 ? "−" : "";
  const word = change === undefined ? "" : change > 0 ? "up" : change < 0 ? "down" : "no change";
  const cell = (label: string, value: string | undefined, sub?: string, highlight?: boolean) => (
    <div className="min-w-0 rounded-xl bg-w-surface-alt/60 px-3 py-2.5">
      <dt className="text-[0.7rem] font-semibold tracking-wide text-w-muted">{label}</dt>
      <dd className={`mt-0.5 font-display text-[1.75rem] font-extrabold leading-tight tabular ${highlight ? "text-w-accent-fg" : "text-w-ink"}`}>{value ?? "–"}</dd>
      <dd className="truncate text-xs text-w-muted">{sub ?? " "}</dd>
    </div>
  );
  const fmt = (v: number) => `${formatValue(v, decimals)}`;
  return (
    <dl className="grid grid-cols-3 gap-2.5">
      {cell("Baseline", baseline && fmt(baseline.value), baseline ? `${unit}, ${formatDayMonth(baseline.date)}` : undefined)}
      {cell("Latest", latest && fmt(latest.value), latest ? `${unit}, ${formatDayMonth(latest.date)}` : undefined)}
      {cell("Change", change === undefined ? undefined : `${sign}${fmt(Math.abs(change))}`, change === undefined ? undefined : `${unit}, ${word}`, change !== undefined && change !== 0)}
    </dl>
  );
}

/** One chart on the Progress screen: a title, what it measures, the three figures, the chart and its table. */
export function MetricCard({ id, title, hint, stats, children }: { id: string; title: string; hint?: string; stats: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="w-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 id={id} className="text-lg font-bold tracking-tight text-w-ink">{title}</h2>
          {hint && <InfoTip label={`About ${title.toLowerCase()}`}>{hint}</InfoTip>}
        </div>
      </div>
      <div className="mt-4">{stats}</div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Shown when a chart has nothing in the range. It says so and what to do, and draws no empty chart. */
export function NoData({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-w-border bg-w-surface-alt px-4 py-4 text-[0.95rem] text-w-muted">{children}</p>;
}

/** Tabs and selects that change what one chart shows (not the date range, which is global and sits above all of them). */
export function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Array<{ value: T; label: string }>; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`min-h-[2.75rem] shrink-0 rounded-full border px-4 text-sm font-semibold transition-all ${o.value === value ? "border-w-ink bg-w-ink text-w-canvas shadow-sm" : "border-w-border bg-w-surface text-w-ink hover:border-w-border-strong hover:bg-w-surface-alt"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
