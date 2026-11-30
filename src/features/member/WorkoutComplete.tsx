import { useEffect, useMemo, useRef } from "react";
import { useLocation, useParams } from "react-router-dom";
import { isApiError, useWorkoutSummary } from "@/api";
import type { WorkoutSummary } from "@/api";
import { Button3DLink } from "@/design/Button3D";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard } from "@/design/Skeleton";
import { EmptyState } from "@/design/States";
import { planStages, shareText } from "@/domain/celebration";
import { BadgePart, GoalPart, RecordPart, ResultPart, VolumePart, WeekPart } from "@/features/member/complete/Parts";
import { Feedback } from "@/features/member/complete/Feedback";
import { ShareButton } from "@/features/member/complete/ShareButton";
import { useReveal } from "@/features/member/complete/useReveal";
import { usePrefersReducedMotion } from "@/hooks/motion";
import { formatWeekdayDate } from "@/lib/when";
import { CheckCircle2, History, Home } from "lucide-react";
import { WorkoutThemeProvider } from "@/features/member/workout/WorkoutTheme";

/** Workout complete (W03, P02, P04): the reward after a workout. */
export default function WorkoutComplete() {
  return (
    <WorkoutThemeProvider>
      <WorkoutCompleteInner />
    </WorkoutThemeProvider>
  );
}

function WorkoutCompleteInner() {
  const { date = "" } = useParams<{ date: string }>();
  const celebrate = (useLocation().state as { celebrate?: boolean } | null)?.celebrate === true;
  const query = useWorkoutSummary(date);

  if (query.isError && isApiError(query.error) && query.error.code === "not_found") {
    return (
      <>
        <h1 className="sr-only">Workout complete</h1>
        <EmptyState title="No finished workout here yet" action={<Button3DLink to="/m" variant="white">Back to Today</Button3DLink>}>
          Finish a workout and its summary appears here.
        </EmptyState>
      </>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-16 p-1 sm:p-2">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ember-700 dark:text-ember-400">
            {formatWeekdayDate(date)} • Summary
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-clay-ink dark:text-white">
            Workout Complete
          </h1>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-mint-100 dark:bg-mint-700/30 px-3 py-1 text-xs font-bold text-mint-800 dark:text-mint-300">
          <CheckCircle2 className="h-3.5 w-3.5 text-mint-600" />
          Verified Session
        </span>
      </header>

      <QueryBoundary query={query} errorTitle="We couldn’t load your summary" skeleton={<SkeletonCard label="Loading your summary" />}>
        {(s) => <Celebration s={s} celebrate={celebrate} />}
      </QueryBoundary>
    </div>
  );
}

function Celebration({ s, celebrate }: { s: WorkoutSummary; celebrate: boolean }) {
  const reduced = usePrefersReducedMotion();
  const skipped = s.status === "skipped";
  const instant = reduced || !celebrate || skipped;
  const stages = useMemo(() => planStages({ hasVolume: s.volumeKg > 0, records: s.records.length, goals: s.targetsReached.length, showWeek: !skipped, badges: s.badges.length }), [s, skipped]);
  const { step, done, active, advance, skipAll } = useReveal(stages, instant);

  const shown = (kind: string) => stages.slice(0, step).filter((x) => x.kind === kind).length;
  const records = done ? s.records.length : shown("record");
  const badges = done ? s.badges.length : shown("badge");
  const pop = !instant;
  const tail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!done) tail.current?.scrollIntoView({ block: "nearest" });
  }, [step, done]);

  const running = (kind: string) => active?.kind === kind;
  const volumeStage = stages.find((x) => x.kind === "volume");
  const text = shareText({ title: s.title, status: s.status, setsDone: s.progress.done, setsTotal: s.progress.total, volumeKg: s.volumeKg, records: s.records });

  const completionPct = s.progress.total > 0 ? Math.round((s.progress.done / s.progress.total) * 100) : 100;

  return (
    <div
      data-stage={active ? `${active.kind}${active.kind === "record" || active.kind === "badge" ? `-${active.index}` : ""}` : "done"}
      className="space-y-5"
      onClick={(e) => {
        if (!done && !(e.target as HTMLElement).closest("button, a, input, textarea, label")) advance();
      }}
    >
      {/* Overview Stat Badges (strictly derived from recorded data) */}
      <div className="grid grid-cols-3 gap-3">
        <div className="clay-flat dark:bg-stadium-900 p-3.5 text-center border border-transparent dark:border-stadium-700">
          <p className="text-xs text-clay-muted dark:text-stadium-400 font-medium">Completion</p>
          <p className="text-xl sm:text-2xl font-extrabold font-display text-mint-700 dark:text-mint-400">{completionPct}%</p>
        </div>
        <div className="clay-flat dark:bg-stadium-900 p-3.5 text-center border border-transparent dark:border-stadium-700">
          <p className="text-xs text-clay-muted dark:text-stadium-400 font-medium">Sets Recorded</p>
          <p className="text-xl sm:text-2xl font-extrabold font-display text-clay-ink dark:text-white">
            {s.progress.done} / {s.progress.total}
          </p>
        </div>
        <div className="clay-flat dark:bg-stadium-900 p-3.5 text-center border border-transparent dark:border-stadium-700">
          <p className="text-xs text-clay-muted dark:text-stadium-400 font-medium">Volume</p>
          <p className="text-xl sm:text-2xl font-extrabold font-display text-ember-700 dark:text-ember-400">
            {s.volumeKg > 0 ? `${s.volumeKg} kg` : "—"}
          </p>
        </div>
      </div>

      <div aria-live="polite" className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
        <div className="lg:col-span-2">
          <ResultPart s={s} pop={pop} />
        </div>
        {s.volumeKg > 0 && (!volumeStage || step > stages.indexOf(volumeStage)) && (
          <VolumePart kg={s.volumeKg} pop={pop} running={running("volume")} ms={volumeStage?.ms ?? 0} />
        )}
        {s.records.slice(0, records).map((r) => (
          <RecordPart key={r.exerciseId} r={r} pop={pop} />
        ))}
        {s.targetsReached.slice(0, done ? s.targetsReached.length : shown("goal")).map((g) => (
          <GoalPart key={g.id} g={g} pop={pop} />
        ))}
        {!skipped && shown("week") + (done ? 1 : 0) > 0 && <WeekPart s={s} pop={pop} running={running("week")} />}
        {s.badges.slice(0, badges).map((b) => (
          <BadgePart key={b.key} b={b} pop={pop} />
        ))}
      </div>

      {s.enteredBy && (
        <p className="text-sm text-clay-muted">
          {s.enteredBy}
          {s.corrected ? ", and corrected afterwards" : ""}.
        </p>
      )}
      <div ref={tail} className="scroll-mb-32" />

      {!done && (
        <div className="flex items-center justify-between text-sm text-clay-muted">
          <span>Tap for the next celebration step</span>
          <button
            type="button"
            onClick={skipAll}
            aria-label="Skip to full summary"
            className="min-h-[2.75rem] px-3 font-bold text-ember-700 underline underline-offset-4"
          >
            Skip Animation
          </button>
        </div>
      )}

      {done && (
        <div className="space-y-5 pt-2">
          {!skipped && <Feedback date={s.date} effort={s.effort} recovery={s.recovery} />}

          {/* Action CTAs: Return to Member Dashboard, View History, Finish */}
          <div className="clay p-5 rounded-[1.75rem] space-y-3">
            <h4 className="text-sm font-bold text-clay-ink">Next Steps</h4>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button3DLink to="/m" size="lg" haptic className="flex-1 font-bold text-center">
                <Home className="h-4 w-4 mr-1.5" />
                Return to Member Dashboard
              </Button3DLink>

              <Button3DLink to="/m/progress" variant="white" size="lg" className="flex-1 font-bold text-center">
                <History className="h-4 w-4 mr-1.5" />
                View Workout History
              </Button3DLink>
            </div>

            {!skipped && (
              <div className="flex justify-center pt-1">
                <ShareButton text={text} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
