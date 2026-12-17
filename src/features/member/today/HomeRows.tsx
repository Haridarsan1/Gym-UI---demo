import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, ChevronRight, Flame, MessageSquareText, Target } from "lucide-react";
import { useHomeGoal } from "@/api/hooks";
import type { TodayData } from "@/api/member";
import { DayStrip } from "@/features/member/today/DayStrip";
import { whenText } from "@/lib/when";

function Row({ to, icon, label, detail, dot }: { to?: string; icon: ReactNode; label: string; detail?: string; dot?: boolean }) {
  const inner = (
    <>
      <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-w-surface-alt text-w-ink">
        {icon}
        {dot && <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-w-accent ring-2 ring-w-surface" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-w-ink">{label}</span>
        {detail && <span className="block truncate text-sm text-w-muted">{detail}</span>}
      </span>
      {to && <ChevronRight className="h-4 w-4 shrink-0 text-w-subtle" aria-hidden="true" />}
    </>
  );
  return (
    <li>
      {to ? (
        <Link to={to} className="flex min-h-[3.25rem] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-w-surface-alt">{inner}</Link>
      ) : (
        <div className="flex min-h-[3.25rem] items-center gap-3 px-4 py-2.5">{inner}</div>
      )}
    </li>
  );
}

const numberText = (n: number) => String(Math.round(n * 10) / 10);

/** Compact rows under the hero: goal, week, next booking, new review. Each opens the screen that has the detail. */
export function HomeRows({ t }: { t: TodayData }) {
  const goal = useHomeGoal().data;
  const { planned, done } = t.week;
  const b = t.nextBooking;
  const left = goal && goal.current !== undefined ? Math.abs(goal.target - goal.current) : undefined;
  const pct = goal?.fraction == null ? undefined : Math.round(goal.fraction * 100);
  return (
    <section aria-label="At a glance" className="w-card overflow-hidden p-0">
      <ul className="divide-y divide-w-border">
        {goal && (
          <Row
            to="/m/progress"
            icon={<Target className="h-4 w-4" aria-hidden="true" />}
            label={goal.title}
            detail={pct !== undefined && pct >= 100 ? "Target reached" : pct === undefined || left === undefined ? `Target ${numberText(goal.target)} ${goal.unit}` : `${pct}%, ${numberText(left)} ${goal.unit} to go`}
          />
        )}
        {t.plan.state === "no_plan" && !t.streakPaused ? (
          <Row icon={<Flame className="h-4 w-4 text-w-muted" aria-hidden="true" />} label="Your first week starts when your plan arrives" />
        ) : (
          <Row
            to="/m/program"
            icon={<Flame className={`h-4 w-4 ${t.streakWeeks > 0 && !t.streakPaused ? "text-w-accent-fg" : "text-w-muted"}`} aria-hidden="true" />}
            label={t.streakPaused ? "Streak paused" : planned ? `${done} of ${planned} workouts this week` : "No workouts this week"}
            detail={t.streakWeeks > 0 ? `${t.streakWeeks}-week streak` : undefined}
          />
        )}
        {(b || t.credits.available > 0) && (
          <Row
            to="/m/book"
            icon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
            label={b ? whenText(b.startsAt, t.nowIso) : "Book a session"}
            detail={`${t.credits.available} ${t.credits.available === 1 ? "session" : "sessions"} left`}
          />
        )}
        {t.newReview && (
          <Row
            to="/m/progress/reviews"
            icon={<MessageSquareText className="h-4 w-4" aria-hidden="true" />}
            label={`New review from Coach ${t.newReview.trainerName.split(" ")[0]}`}
            dot
          />
        )}
      </ul>
      <div className="border-t border-w-border px-4 pb-3"><DayStrip days={t.weekDays} /></div>
    </section>
  );
}
