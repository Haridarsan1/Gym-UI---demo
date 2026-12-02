import { useParams, Link } from "react-router-dom";
import { ChevronLeft, Dumbbell, Clock, Layers, Play, BookOpen, ShieldCheck } from "lucide-react";
import { useWorkout } from "@/api/memberHooks";
import { Button3DLink } from "@/design/Button3D";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard, SkeletonRows } from "@/design/Skeleton";
import { describeTarget } from "@/domain/workout";
import { getExerciseMetadata } from "./exerciseLibrary";
import { formatWeekdayDate } from "@/lib/when";
import { WorkoutThemeProvider } from "./WorkoutTheme";

export default function WorkoutOverview() {
  const { date = "" } = useParams<{ date: string }>();
  const query = useWorkout(date);

  return (
    <WorkoutThemeProvider>
      <QueryBoundary query={query} errorTitle="We couldn’t open your workout overview" skeleton={<OverviewSkeleton />}>
        {(w) => <OverviewContent view={w} date={date} />}
      </QueryBoundary>
    </WorkoutThemeProvider>
  );
}

function OverviewContent({
  view: w,
  date,
}: {
  view: NonNullable<ReturnType<typeof useWorkout>["data"]>;
  date: string;
}) {
  const totalExercises = w.exercises.length;
  const totalSets = w.exercises.reduce((acc, x) => acc + x.prescription.sets, 0);
  const estimatedMinutes = w.minutes;

  const equipmentSet = new Set<string>();
  w.exercises.forEach((x) => x.exercise.equipment.forEach((eq) => equipmentSet.add(eq)));
  const equipmentList = Array.from(equipmentSet);

  const muscleSet = new Set<string>();
  w.exercises.forEach((x) => x.exercise.muscleGroups.forEach((mg) => muscleSet.add(mg)));
  const muscleList = Array.from(muscleSet);

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-12 p-1 sm:p-2">
      <div>
        <Link
          to="/m/workouts"
          className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-w-muted transition-colors hover:bg-w-surface-alt hover:text-w-ink"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Back to Workout Studio
        </Link>
      </div>

      {/* Header Card */}
      <header className="w-card space-y-4 p-6 sm:p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-w-accent-fg">
            {formatWeekdayDate(w.date)} · Week {w.weekNumber}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-w-ink sm:text-4xl">
            {w.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-w-muted">
            Follow the guided 3D demonstrations to learn optimal biomechanics, lock in proper joint angles, and record your sets with confidence.
          </p>
        </div>

        {/* Quick Highlights Bar */}
        <div className="grid grid-cols-3 gap-3 pt-2">
          <div className="rounded-xl border border-w-border bg-w-surface-alt p-3">
            <div className="flex items-center gap-1.5 text-xs text-w-muted">
              <Clock className="h-3.5 w-3.5 text-w-accent-fg" aria-hidden="true" />
              <span>Est. Duration</span>
            </div>
            <p className="mt-1 font-display text-lg font-bold text-w-ink">{estimatedMinutes} MIN</p>
          </div>
          <div className="rounded-xl border border-w-border bg-w-surface-alt p-3">
            <div className="flex items-center gap-1.5 text-xs text-w-muted">
              <Dumbbell className="h-3.5 w-3.5 text-w-accent-fg" aria-hidden="true" />
              <span>Exercises</span>
            </div>
            <p className="mt-1 font-display text-lg font-bold text-w-ink">{totalExercises}</p>
          </div>
          <div className="rounded-xl border border-w-border bg-w-surface-alt p-3">
            <div className="flex items-center gap-1.5 text-xs text-w-muted">
              <Layers className="h-3.5 w-3.5 text-w-accent-fg" aria-hidden="true" />
              <span>Total Sets</span>
            </div>
            <p className="mt-1 font-display text-lg font-bold text-w-ink">{totalSets}</p>
          </div>
        </div>

        {/* Target Muscles */}
        <div className="space-y-1.5 pt-1">
          <p className="text-xs font-semibold text-w-muted">Target Muscle Groups</p>
          <div className="flex flex-wrap gap-1.5">
            {muscleList.map((m) => (
              <span
                key={m}
                className="rounded-full bg-w-accent-soft px-3 py-1 text-xs font-semibold capitalize text-w-accent-fg"
              >
                {m}
              </span>
            ))}
          </div>
        </div>

        {/* Equipment Required */}
        {equipmentList.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-w-muted">Equipment Needed</p>
            <div className="flex flex-wrap gap-1.5">
              {equipmentList.map((eq) => (
                <span
                  key={eq}
                  className="rounded-xl border border-w-border bg-w-surface-alt px-2.5 py-1 text-xs font-semibold capitalize text-w-ink"
                >
                  {eq}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Trainer Instructions */}
        <div className="space-y-1.5 rounded-xl border border-w-lavender/35 bg-w-lavender-soft p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-w-lavender-fg">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Trainer Guidance ({w.authorName})</span>
          </div>
          <p className="text-xs leading-relaxed text-w-ink">
            Prioritize deliberate eccentric control over weight. Review the 3D demonstrations before starting each exercise to verify posture and range of motion.
          </p>
        </div>

        {/* Primary CTA */}
        <div className="pt-2">
          <Button3DLink
            to={`/m/workout/${date}`}
            size="lg"
            haptic
            className="w-full text-center text-lg font-bold"
          >
            <Play className="h-5 w-5 mr-1" />
            Start Workout
          </Button3DLink>
        </div>
      </header>

      {/* Ordered Exercise List */}
      <section aria-labelledby="exercises-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="exercises-heading" className="text-xl font-bold tracking-tight text-w-ink">
            Prescribed Exercises ({totalExercises})
          </h2>
          <span className="text-xs text-w-muted">Tap any movement to open 3D learning</span>
        </div>

        <div className="space-y-3">
          {w.exercises.map((x, index) => {
            const meta = getExerciseMetadata(x.exercise.id, x.exercise.name);
            const p = x.prescription;
            const targetText = describeTarget(p);

            return (
              <div
                key={x.prescription.order}
                className="w-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-w-border bg-w-surface-alt font-display text-sm font-bold text-w-ink">
                    {index + 1}
                  </span>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base font-bold text-w-ink sm:text-lg">
                        {x.exercise.name}
                      </h3>
                      <span className="rounded-md bg-w-accent-soft px-2 py-0.5 text-[0.68rem] font-bold uppercase text-w-accent-fg">
                        {p.section}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-w-muted">
                      Target: <span className="font-semibold text-w-ink">{targetText}</span>
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {meta.primaryMuscles.slice(0, 2).map((pm) => (
                        <span key={pm} className="text-[0.68rem] text-w-subtle">
                          #{pm}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                  <Link
                    to={`/m/workout/${date}/learn/${x.exercise.id}`}
                    className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border border-w-border bg-w-surface-alt px-3.5 text-xs font-bold text-w-accent-fg transition-colors hover:border-w-border-strong"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Learn 3D Form
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-4">
          <Button3DLink
            to={`/m/workout/${date}`}
            size="lg"
            haptic
            className="w-full text-center font-bold"
          >
            <Play className="h-5 w-5 mr-1" />
            Start Workout Now
          </Button3DLink>
        </div>
      </section>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6 max-w-3xl mx-auto" role="status" aria-label="Loading workout overview">
      <SkeletonCard />
      <SkeletonRows rows={4} />
    </div>
  );
}
