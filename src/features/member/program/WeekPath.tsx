import { Check, ChevronRight, Circle, Dumbbell, Minus, Moon, type LucideIcon } from "lucide-react";
import type { ProgramDay, ProgramDayState } from "@/api";
import { cn } from "@/lib/format";
import { formatWeekdayDate } from "@/lib/when";

/** Words and look for each day. Skipped and missed are neutral stone/muted, never red. */
const LOOK: Record<Exclude<ProgramDayState, "rest">, { icon: LucideIcon; label: string; node: string; card: string }> = {
  done: { icon: Check, label: "Done", node: "bg-w-sage-soft text-w-sage-fg border border-w-sage/40", card: "" },
  partial: { icon: Check, label: "Partly done", node: "bg-w-lavender-soft text-w-lavender-fg border border-w-lavender/50", card: "" },
  skipped: { icon: Minus, label: "Skipped", node: "bg-w-surface-alt text-w-muted border border-w-border", card: "" },
  missed: { icon: Circle, label: "Not logged", node: "bg-w-surface text-w-subtle border border-w-border-strong", card: "" },
  today: { icon: Dumbbell, label: "Today", node: "bg-w-accent text-white ring-4 ring-w-accent-soft", card: "border-w-accent/60" },
  upcoming: { icon: Dumbbell, label: "Coming up", node: "bg-w-surface text-w-lavender-fg border-2 border-w-lavender/60", card: "" },
};

/**
 * One week as a path: a line down the left with a round marker for each day. Workout days open a preview; rest days
 * are quiet markers, so the path still reads as a week.
 */
export function WeekPath({ days, onOpen, selected, inline }: { days: ProgramDay[]; onOpen: (date: string) => void; selected?: string | null; inline?: boolean }) {
  return (
    <ol className="relative space-y-3 before:absolute before:bottom-6 before:left-[1.65rem] before:top-6 before:w-0.5 before:rounded-full before:bg-w-border before:content-['']" aria-label="Days of the week">
      {days.map((d) => (d.state === "rest" ? <RestRow key={d.date} date={d.date} /> : <WorkoutRow key={d.date} day={d} state={d.state} onOpen={onOpen} selected={selected === d.date} inline={inline} />))}
    </ol>
  );
}

function RestRow({ date }: { date: string }) {
  return (
    <li className="relative flex min-h-[2.75rem] items-center gap-4 pl-[0.7rem] text-sm text-w-muted">
      <span aria-hidden="true" className="relative z-10 grid h-8 w-8 place-items-center rounded-full border border-w-border bg-w-surface-alt text-w-subtle">
        <Moon className="h-4 w-4" />
      </span>
      <span>
        <span className="font-semibold text-w-ink">{formatWeekdayDate(date)}</span>, rest day
      </span>
    </li>
  );
}

function WorkoutRow({ day, state, onOpen, selected, inline }: { day: ProgramDay; state: Exclude<ProgramDayState, "rest">; onOpen: (date: string) => void; selected: boolean; inline?: boolean }) {
  const look = LOOK[state];
  const Icon = look.icon;
  return (
    <li className="relative">
      <button
        type="button"
        aria-haspopup={inline ? undefined : "dialog"}
        aria-current={selected ? "true" : undefined}
        onClick={() => onOpen(day.date)}
        className={cn(
          "w-card flex min-h-[4.5rem] w-full cursor-pointer items-center gap-4 p-3 pr-4 text-left transition-colors hover:border-w-border-strong hover:bg-w-surface-alt/40",
          look.card,
          selected && "ring-2 ring-w-accent",
        )}
      >
        <span aria-hidden="true" className={cn("relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full", look.node)}>
          <Icon className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold uppercase tracking-[0.06em] text-w-subtle">{formatWeekdayDate(day.date)}</span>
          <span className="block truncate text-lg font-bold text-w-ink">{day.title}</span>
          <span className="block text-sm text-w-muted">
            {look.label}, {day.exerciseCount} exercises, about {day.minutes} min
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-w-subtle" aria-hidden="true" />
        <span className="sr-only">Preview {day.title}</span>
      </button>
    </li>
  );
}
