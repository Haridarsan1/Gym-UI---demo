import type { ReactNode } from "react";
import { describeTrend, type Tone, type Trend } from "@/domain/trend";
import { cn } from "@/lib/format";

const TONE: Record<Tone, string> = {
  good: "text-status-active-fg",
  bad: "text-status-danger-fg",
  neutral: "text-w-muted",
};
const ARROW = { up: "▲", down: "▼", flat: "–" } as const;

/** The move against the previous period: an arrow and a size, in colour and in words, so colour is never the only signal. */
export function TrendChip({ trend, days, className }: { trend: Trend; days?: number; className?: string }) {
  const text = describeTrend(trend, days);
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-semibold tabular", TONE[trend.tone], className)} title={text}>
      <span aria-hidden="true">{ARROW[trend.direction]}</span>
      <span aria-hidden="true">{trend.direction === "flat" ? "No change" : `${trend.amount}${trend.unit === "%" ? "%" : " pts"}`}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

/**
 * A key number: big value, a label, an optional short note and, when there is a real previous number, its trend.
 * Use inside a `<dl>`. With no trend nothing is shown in its place. `bare` leaves off the card, for a strip of figures that draws its own frame.
 */
export function Stat({ label, value, unit, note, trend, days, bare, className, valueClassName, children }: { label: string; value: string; unit?: string; note?: string; trend?: Trend | null; days?: number; bare?: boolean; className?: string; valueClassName?: string; children?: ReactNode }) {
  return (
    <div className={cn(!bare && "clay p-4", className)}>
      {children}
      <dt className={cn("text-sm", bare ? "text-w-muted" : "text-clay-muted")}>{label}</dt>
      <dd className={cn("font-display font-extrabold tabular", valueClassName ?? "text-2xl lg:text-3xl")}>
        {value}
        {unit && <span className="ml-1 font-sans text-sm font-semibold text-w-muted">{unit}</span>}
      </dd>
      {trend && (
        <dd>
          <TrendChip trend={trend} days={days} />
        </dd>
      )}
      {note && <dd className={cn("text-xs", bare ? "text-w-muted" : "text-clay-muted")}>{note}</dd>}
    </div>
  );
}
