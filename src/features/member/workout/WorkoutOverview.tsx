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
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-clay-muted dark:text-stadium-300 hover:text-clay-ink dark:hover:text-white"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Workout Studio
        </Link>
      </div>

      {/* Header Card */}
      <header className="clay dark:bg-stadium-900 p-6 sm:p-8 rounded-[2rem] border border-transparent dark:border-stadium-700 space-y-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ember-700 dark:text-ember-400">
            {formatWeekdayDate(w.date)} • Week {w.weekNumber}
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-extrabold tracking-tight text-clay-ink dark:text-white">
            {w.title}
          </h1>
          <p className="mt-2 text-sm text-clay-muted dark:text-stadium-300 leading-relaxed">
            Follow the guided 3D demonstrations to learn optimal biomechanics, lock in proper joint angles, and record your sets with confidence.
          </p>
        </div>

        {/* Quick Highlights Bar */}
        <div className="grid grid-cols-3 gap-3 pt-2">
          <div className="rounded-2xl bg-clay-canvas dark:bg-stadium-800 p-3 border border-clay-line/70 dark:border-stadium-700">
            <div className="flex items-center gap-1.5 text-xs text-clay-muted dark:text-stadium-400">
              <Clock className="h-3.5 w-3.5 text-ember-600" />
              <span>Est. Duration</span>
            </div>
            <p className="mt-1 font-display text-lg font-bold text-clay-ink dark:text-white">{estimatedMinutes} MIN</p>
          </div>
          <div className="rounded-2xl bg-clay-canvas dark:bg-stadium-800 p-3 border border-clay-line/70 dark:border-stadium-700">
            <div className="flex items-center gap-1.5 text-xs text-clay-muted dark:text-stadium-400">
              <Dumbbell className="h-3.5 w-3.5 text-ember-600" />
              <span>Exercises</span>
            </div>
            <p className="mt-1 font-display text-lg font-bold text-clay-ink dark:text-white">{totalExercises}</p>
          </div>
          <div className="rounded-2xl bg-clay-canvas dark:bg-stadium-800 p-3 border border-clay-line/70 dark:border-stadium-700">
            <div className="flex items-center gap-1.5 text-xs text-clay-muted dark:text-stadium-400">
              <Layers className="h-3.5 w-3.5 text-ember-600" />
              <span>Total Sets</span>
            </div>
            <p className="mt-1 font-display text-lg font-bold text-clay-ink dark:text-white">{totalSets}</p>
          </div>
        </div>

        {/* Target Muscles */}
        <div className="space-y-1.5 pt-1">
          <p className="text-xs font-bold text-clay-muted dark:text-stadium-400">Target Muscle Groups:</p>
          <div className="flex flex-wrap gap-1.5">
            {muscleList.map((m) => (
              <span
                key={m}
                className="rounded-full bg-ember-100 dark:bg-ember-950/60 px-3 py-1 text-xs font-bold text-ember-800 dark:text-ember-300 capitalize"
              >
                {m}
              </span>
            ))}
          </div>
        </div>

        {/* Equipment Required */}
        {equipmentList.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-clay-muted dark:text-stadium-400">Equipment Needed:</p>
            <div className="flex flex-wrap gap-1.5">
              {equipmentList.map((eq) => (
                <span
                  key={eq}
                  className="rounded-xl bg-clay-canvas dark:bg-stadium-800 px-2.5 py-1 text-xs font-semibold text-clay-ink dark:text-clay-canvas border border-clay-line dark:border-stadium-700 capitalize"
                >
                  {eq}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Trainer Instructions */}
        <div className="rounded-2xl bg-clay-lavender/70 dark:bg-stadium-800 p-4 border border-lilac-200/50 dark:border-stadium-700 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-lilac-700 dark:text-lilac-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Trainer Guidance ({w.authorName})</span>
          </div>
          <p className="text-xs text-clay-ink dark:text-clay-canvas leading-relaxed">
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
        <div className="flex items-center justify-between">
          <h2 id="exercises-heading" className="text-xl font-bold tracking-tight text-clay-ink dark:text-white">
            Prescribed Exercises ({totalExercises})
          </h2>
          <span className="text-xs text-clay-muted dark:text-stadium-400">Tap any movement to open 3D learning</span>
        </div>

        <div className="space-y-3">
          {w.exercises.map((x, index) => {
            const meta = getExerciseMetadata(x.exercise.id, x.exercise.name);
            const p = x.prescription;
            const targetText = describeTarget(p);

            return (
              <div
                key={x.prescription.order}
                className="clay dark:bg-stadium-900 p-4 sm:p-5 rounded-2xl border border-transparent dark:border-stadium-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-clay-canvas dark:bg-stadium-800 border border-clay-line dark:border-stadium-700 text-sm font-bold font-display text-clay-ink dark:text-white">
                    {index + 1}
                  </span>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base sm:text-lg font-bold text-clay-ink dark:text-white truncate">
                        {x.exercise.name}
                      </h3>
                      <span className="rounded-md bg-clay-peach dark:bg-ember-950/60 px-2 py-0.5 text-[0.68rem] font-bold text-ember-800 dark:text-ember-300 uppercase">
                        {p.section}
                      </span>
                    </div>

                    <p className="text-xs text-clay-muted dark:text-stadium-300 font-medium">
                      Target: <span className="font-semibold text-clay-ink dark:text-white">{targetText}</span>
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {meta.primaryMuscles.slice(0, 2).map((pm) => (
                        <span key={pm} className="text-[0.68rem] text-clay-muted dark:text-stadium-400">
                          #{pm}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <Link
                    to={`/m/workout/${date}/learn/${x.exercise.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-clay-canvas dark:bg-stadium-800 px-3 py-2 text-xs font-bold text-ember-700 dark:text-ember-300 border border-clay-line dark:border-stadium-700 hover:bg-clay-peach transition-colors"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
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
