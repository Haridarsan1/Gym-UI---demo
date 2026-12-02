import { useEffect, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useProgram } from "@/api";
import type { ProgramData } from "@/api";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/design/States";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard, SkeletonRows } from "@/design/Skeleton";
import { addDays } from "@/domain/dates";
import { MEDIA, useMediaQuery } from "@/design/useMediaQuery";
import { PreviewBody, PreviewSheet } from "@/features/member/program/PreviewSheet";
import { WeekPath } from "@/features/member/program/WeekPath";
import { formatDate, formatDayMonth } from "@/lib/when";

/** Program path (T03, T06): the plan as weeks of workouts. Tap a workout to preview it; go back to see how past weeks went. */
export default function Program() {
  const query = useProgram();
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-w-subtle">Your training plan, week by week</p>
          <h1 className="text-[1.8rem] font-bold leading-tight tracking-tight text-w-ink lg:text-[2.2rem]">Program</h1>
        </div>
        <Link
          to="/m/bookings"
          className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-full border border-w-border bg-w-surface px-4 text-sm font-semibold text-w-ink shadow-sm transition-colors hover:border-w-border-strong hover:bg-w-surface-alt"
        >
          <CalendarDays className="h-4 w-4 text-w-accent-fg" aria-hidden="true" />
          PT Bookings
        </Link>
      </header>
      <QueryBoundary query={query} errorTitle="We couldn’t load your program" skeleton={<ProgramSkeleton />}>
        {(p) => (p.weeks.length ? <ProgramContent p={p} /> : <NoPlan />)}
      </QueryBoundary>
    </div>
  );
}

function NoPlan() {
  return (
    <EmptyState title="Your plan is on its way" action={<Link to="/m" className="btn3d" data-variant="white">Back to Home</Link>}>
      Your trainer will publish your plan here. When it is ready you will see each week as a path of workouts.
    </EmptyState>
  );
}

function ProgramContent({ p }: { p: ProgramData }) {
  const currentIndex = Math.max(0, p.weeks.findIndex((w) => w.isCurrent));
  const [params, setParams] = useSearchParams();
  const wanted = params.get("date");
  const split = useMediaQuery(MEDIA.desktop);
  const wantedIndex = wanted ? p.weeks.findIndex((w) => w.days.some((d) => d.date === wanted)) : -1;
  const [index, setIndex] = useState(wantedIndex >= 0 ? wantedIndex : currentIndex);
  const [preview, setPreview] = useState<string | null>(() => (wanted && wantedIndex >= 0 && p.weeks[wantedIndex]!.days.some((d) => d.date === wanted && d.state !== "rest") ? wanted : null));
  useEffect(() => setIndex((i) => Math.min(i, p.weeks.length - 1)), [p.weeks.length]);
  const week = p.weeks[index]!;
  const end = addDays(week.weekStart, 6);
  const workoutDays = week.days.filter((d) => d.state !== "rest");
  const fallback = (workoutDays.find((d) => d.state === "today") ?? workoutDays.find((d) => d.state === "upcoming") ?? workoutDays[0])?.date ?? null;
  const shown = split ? (preview && workoutDays.some((d) => d.date === preview) ? preview : fallback) : null;
  const open = (date: string) => {
    setPreview(date);
    if (split) setParams({ date }, { replace: true });
  };
  const pct = week.workouts > 0 ? Math.round((week.done / week.workouts) * 100) : 0;

  return (
    <div className="space-y-6">
      <section aria-labelledby="plan-title" className="w-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-w-champagne-soft px-3 py-1 text-xs font-semibold text-w-champagne-fg">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Current plan, version {p.current!.versionNumber}
            </span>
            <h2 id="plan-title" className="pt-1 text-xl font-bold tracking-tight text-w-ink sm:text-2xl">
              {p.current!.name}
            </h2>
            <p className="text-sm text-w-muted">
              Version {p.current!.versionNumber} from Coach {p.current!.authorName.split(" ")[0]}, started {formatDate(p.current!.startedOn)}
            </p>
          </div>
          <div className="min-w-[9rem] rounded-xl border border-w-border bg-w-surface-alt px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-w-muted">
              <span>{week.isCurrent ? "This week" : `Week ${week.weekNumber}`}</span>
              <span className="text-w-ink tabular">{week.done}/{week.workouts}</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-w-border">
              <div className="h-full rounded-full bg-w-accent transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
        {p.current!.notes && (
          <p className="mt-4 rounded-xl border border-w-border bg-w-surface-alt/70 px-4 py-3 text-[0.95rem] leading-relaxed text-w-ink">
            {p.current!.notes}
          </p>
        )}
        {p.earlier.length > 0 && (
          <details className="mt-4 rounded-xl border border-w-border bg-w-lavender-soft/60 px-4 py-2">
            <summary className="flex min-h-[2.75rem] cursor-pointer items-center text-sm font-semibold text-w-ink">
              Earlier plans ({p.earlier.length})
            </summary>
            <ul className="space-y-1.5 pb-2 text-sm text-w-muted">
              {p.earlier.map((e) => (
                <li key={e.versionNumber}>
                  <span className="font-semibold text-w-ink">{e.name}</span>, version {e.versionNumber}, {formatDayMonth(e.startedOn)} to {formatDate(e.endedOn)}
                </li>
              ))}
              <li className="pt-1 text-xs text-w-subtle">Workouts and results from earlier plans are kept exactly as they were.</li>
            </ul>
          </details>
        )}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">
        <section aria-labelledby="week-label" className="space-y-4">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-w-border bg-w-surface px-3 py-2.5">
            <Button variant="ink" aria-label="Previous week" disabled={index === 0} onClick={() => setIndex(index - 1)} className="!h-11 !w-11 !p-0">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </Button>
            <div className="text-center">
              <h2 id="week-label" className="font-bold text-w-ink">{week.isCurrent ? "This week" : `Week ${week.weekNumber}`}</h2>
              <p className="text-sm text-w-muted">
                {formatDayMonth(week.weekStart)} to {formatDayMonth(end)}, {week.done} of {week.workouts} done
              </p>
            </div>
            <Button variant="ink" aria-label="Next week" disabled={index === p.weeks.length - 1} onClick={() => setIndex(index + 1)} className="!h-11 !w-11 !p-0">
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
          {index !== currentIndex && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setIndex(currentIndex)}
                className="inline-flex min-h-[2.75rem] items-center rounded-full border border-w-border bg-w-surface px-4 text-sm font-semibold text-w-ink hover:bg-w-surface-alt"
              >
                Back to this week
              </button>
            </div>
          )}
          <WeekPath days={week.days} onOpen={open} selected={shown} inline={split} />
        </section>
        {split && (
          <section aria-label="Selected workout" className="w-card sticky top-6 p-6">
            {shown ? (
              <PreviewBody date={shown} />
            ) : (
              <p className="text-w-muted">A rest week. Pick another week on the left to preview its workouts.</p>
            )}
          </section>
        )}
      </div>
      {!split && <PreviewSheet date={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}

function ProgramSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading your program">
      <SkeletonCard />
      <SkeletonRows rows={4} />
    </div>
  );
}
