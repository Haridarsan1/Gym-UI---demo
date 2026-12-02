import { ChevronLeft, ChevronRight } from "lucide-react";
import type { BookingView } from "@/api";
import { addDays, istDateOf, weekStart } from "@/domain/dates";
import { formatDayMonth } from "@/lib/when";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * Interactive 7-day horizontal calendar strip for personal training sessions.
 * Selecting a day filters or highlights that day’s agenda.
 */
export function WeeklySchedule({
  today,
  weekMonday,
  selectedDay,
  upcoming,
  past,
  onSelectDay,
  onChangeWeek,
}: {
  today: string;
  weekMonday: string;
  selectedDay: string | null;
  upcoming: BookingView[];
  past: BookingView[];
  onSelectDay: (day: string | null) => void;
  onChangeWeek: (monday: string) => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekMonday, i));
  const upcomingByDay = new Set(upcoming.map((b) => istDateOf(b.startsAt)));
  const pastByDay = new Set(past.map((b) => istDateOf(b.startsAt)));
  const thisMonday = weekStart(today);

  return (
    <section aria-label="Weekly schedule calendar" className="w-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold tracking-tight text-w-ink">
            Weekly schedule
          </h2>
          <p className="text-xs font-medium text-w-muted">
            {formatDayMonth(days[0]!)} – {formatDayMonth(days[6]!)}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {weekMonday !== thisMonday && (
            <button
              type="button"
              onClick={() => {
                onChangeWeek(thisMonday);
                onSelectDay(null);
              }}
              className="min-h-[2.75rem] rounded-xl border border-w-border bg-w-surface-alt px-3 text-xs font-bold text-w-ink transition-colors hover:border-w-border-strong"
            >
              This week
            </button>
          )}
          <button
            type="button"
            aria-label="Previous week"
            onClick={() => onChangeWeek(addDays(weekMonday, -7))}
            className="grid h-11 w-11 place-items-center rounded-xl border border-w-border bg-w-surface text-w-ink transition-colors hover:bg-w-surface-alt"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next week"
            onClick={() => onChangeWeek(addDays(weekMonday, 7))}
            className="grid h-11 w-11 place-items-center rounded-xl border border-w-border bg-w-surface text-w-ink transition-colors hover:bg-w-surface-alt"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="-mx-4 mt-3 grid grid-cols-7 gap-0.5 sm:mx-0 sm:gap-2" role="listbox" aria-label="Days of the week">
        {days.map((day, idx) => {
          const isToday = day === today;
          const isSelected = selectedDay === day;
          const hasUpcoming = upcomingByDay.has(day);
          const hasPast = pastByDay.has(day);
          const dayNum = Number(day.slice(8, 10));

          return (
            <button
              key={day}
              type="button"
              role="option"
              aria-selected={isSelected}
              aria-label={`${WEEKDAYS[idx]} ${formatDayMonth(day)}${hasUpcoming ? ", session booked" : hasPast ? ", past session" : ""}`}
              onClick={() => onSelectDay(isSelected ? null : day)}
              className={`flex min-h-[4.25rem] flex-col items-center justify-center rounded-xl border px-1 py-2 transition-all ${
                isSelected
                  ? "border-w-accent bg-w-accent text-white shadow-sm"
                  : isToday
                    ? "border-w-ink bg-w-surface-alt text-w-ink"
                    : "border-w-border bg-w-surface text-w-ink hover:border-w-border-strong hover:bg-w-surface-alt/60"
              }`}
            >
              <span className={`text-[0.68rem] font-semibold tracking-wide ${isSelected ? "text-white/85" : "text-w-muted"}`}>
                {WEEKDAYS[idx]}
              </span>
              {" "}
              <span className="mt-0.5 font-display text-xl font-extrabold leading-none tabular">
                {dayNum}
              </span>
              <span className="mt-1.5 flex h-1.5 items-center gap-1" aria-hidden="true">
                {hasUpcoming && (
                  <span className={`h-1.5 w-1.5 rounded-full ${isSelected ? "bg-white" : "bg-w-accent"}`} />
                )}
                {!hasUpcoming && hasPast && (
                  <span className={`h-1.5 w-1.5 rounded-full ${isSelected ? "bg-white/80" : "bg-w-sage"}`} />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {selectedDay && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-w-surface-alt px-3.5 py-2 text-xs">
          <span className="font-semibold text-w-ink">
            Filtering agenda for {formatDayMonth(selectedDay)}
          </span>
          <button
            type="button"
            onClick={() => onSelectDay(null)}
            className="font-bold text-w-accent-fg underline underline-offset-4"
          >
            Show all
          </button>
        </div>
      )}
    </section>
  );
}
