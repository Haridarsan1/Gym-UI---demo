import { Link } from "react-router-dom";
import { Dumbbell, Calendar, Clock, Flame, CheckCircle2, Play, UserCheck, Sparkles, Moon, Sun } from "lucide-react";
import { useToday } from "@/api/hooks";
import { useProgram, useWorkout } from "@/api/memberHooks";
import { Button3DLink } from "@/design/Button3D";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard, SkeletonRows } from "@/design/Skeleton";
import { formatWeekdayDate } from "@/lib/when";
import { WorkoutThemeProvider, useWorkoutTheme } from "./WorkoutTheme";

export default function WorkoutHome() {
  return (
    <WorkoutThemeProvider>
      <WorkoutHomeInner />
    </WorkoutThemeProvider>
  );
}

function WorkoutHomeInner() {
  const todayQuery = useToday();
  const programQuery = useProgram();
  const workoutDate = todayQuery.data?.plan.state === "workout" ? todayQuery.data.plan.date : "";
  const workoutQuery = useWorkout(workoutDate, !!workoutDate);

  return (
    <QueryBoundary query={todayQuery} errorTitle="We couldn’t load your workouts" skeleton={<WorkoutHomeSkeleton />}>
      {(t) => (
        <WorkoutHomeContent
          today={t}
          program={programQuery.data}
          workout={workoutQuery.data}
        />
      )}
    </QueryBoundary>
  );
}

function shortWeekday(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00+05:30`);
  return Number.isNaN(d.getTime()) ? isoDate.slice(-2) : d.toLocaleDateString("en-US", { weekday: "short" });
}

function WorkoutHomeContent({
  today: t,
  program,
  workout,
}: {
  today: NonNullable<ReturnType<typeof useToday>["data"]>;
  program?: ReturnType<typeof useProgram>["data"];
  workout?: ReturnType<typeof useWorkout>["data"];
}) {
  const { theme, preference, setPreference } = useWorkoutTheme();
  const p = t.plan;
  const isWorkout = p.state === "workout";
  const workoutPlan = isWorkout ? p : null;
  const resume = workoutPlan?.logStatus === "draft";
  const completed = workoutPlan?.logStatus === "completed" || workoutPlan?.logStatus === "partial";
  const workoutDate = workoutPlan?.date || t.today;
  const title = workout?.title ?? workoutPlan?.title ?? (p.state === "rest" ? "Rest Day" : "No Workout Scheduled");

  // Consistent stats from WorkoutView when available, falling back to TodayData
  const minutes = workout?.minutes ?? workoutPlan?.minutes ?? 0;
  const exerciseCount = workout ? workout.exercises.length : (workoutPlan?.exerciseCount ?? 0);
  const exercises = workout ? workout.exercises.map((x) => x.exercise.name) : (workoutPlan?.exercises ?? []);

  const targetMuscles = workout
    ? Array.from(new Set(workout.exercises.flatMap((x) => x.exercise.muscleGroups)))
    : [];
  const targetLabel = targetMuscles.length
    ? targetMuscles.slice(0, 2).map((m) => m.charAt(0).toUpperCase() + m.slice(1)).join(" / ")
    : isWorkout ? "Full Session" : "Recovery";

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-1 sm:p-2">
      {/* Header with Theme Selector */}
      <header className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-ember-700 dark:text-ember-400">
            Guided 3D Fitness
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-clay-ink dark:text-white">
            Workout Studio
          </h1>
        </div>

        {/* Restrained theme switcher */}
        <div className="flex items-center rounded-full bg-clay-canvas dark:bg-stadium-900 border border-clay-line dark:border-stadium-700 p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setPreference("light")}
            aria-label="Light mode"
            className={`p-1.5 rounded-full transition-colors ${
              preference === "light"
                ? "bg-white text-ember-700 shadow-xs"
                : "text-clay-muted dark:text-stadium-400 hover:text-clay-ink"
            }`}
          >
            <Sun className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setPreference("dark")}
            aria-label="Dark mode"
            className={`p-1.5 rounded-full transition-colors ${
              preference === "dark"
                ? "bg-stadium-800 text-ember-400 shadow-xs"
                : "text-clay-muted dark:text-stadium-400 hover:text-clay-ink"
            }`}
          >
            <Moon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setPreference("system")}
            aria-label="System theme"
            aria-pressed={preference === "system"}
            className={`px-2 py-1 text-xs font-semibold rounded-full transition-colors ${
              preference === "system"
                ? "bg-white dark:bg-stadium-800 text-clay-ink dark:text-white shadow-xs"
                : "text-clay-muted dark:text-stadium-400 hover:text-clay-ink"
            }`}
          >
            Auto ({theme})
          </button>
        </div>
      </header>

      {/* TODAY'S ASSIGNED WORKOUT HERO */}
      <section
        aria-labelledby="hero-workout-title"
        className="clay bg-gradient-to-br from-ember-50 via-white to-ember-100/50 dark:from-stadium-900 dark:via-stadium-800 dark:to-stadium-950 p-6 sm:p-8 rounded-[2rem] border border-ember-200/60 dark:border-stadium-700 relative overflow-hidden"
      >
        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-ember-100 dark:bg-ember-800/50 px-3 py-1 text-xs font-bold text-ember-800 dark:text-ember-300">
              <Sparkles className="h-3.5 w-3.5 text-ember-600" />
              {completed ? "Completed Today" : resume ? "Session in Progress" : "Today’s Assigned Workout"}
            </span>
            <span className="text-xs font-medium text-clay-muted dark:text-stadium-400">
              {formatWeekdayDate(t.today)}
            </span>
          </div>

          <div>
            <h2 id="hero-workout-title" className="text-2xl sm:text-4xl font-extrabold tracking-tight text-clay-ink dark:text-white">
              {title}
            </h2>
            <p className="mt-1 text-sm text-clay-muted dark:text-stadium-300">
              {isWorkout
                ? "Trainer-curated workout with guided 3D biomechanical demonstrations and real-time set tracking."
                : p.state === "rest" && p.next
                ? `Next scheduled workout: ${p.next.title} on ${formatWeekdayDate(p.next.date)}.`
                : "Rest and recovery are part of your training plan."}
            </p>
          </div>

          {isWorkout && (
            <>
              {/* Quick Metrics */}
              <div className="grid grid-cols-3 gap-3 py-2">
                <div className="rounded-2xl bg-white/80 dark:bg-stadium-800/80 p-3 border border-clay-line/70 dark:border-stadium-700">
                  <div className="flex items-center gap-1.5 text-xs text-clay-muted dark:text-stadium-400">
                    <Clock className="h-3.5 w-3.5 text-ember-600" />
                    <span>Duration</span>
                  </div>
                  <p className="mt-1 text-base sm:text-lg font-bold font-display text-clay-ink dark:text-white">
                    {minutes} MIN
                  </p>
                </div>
                <div className="rounded-2xl bg-white/80 dark:bg-stadium-800/80 p-3 border border-clay-line/70 dark:border-stadium-700">
                  <div className="flex items-center gap-1.5 text-xs text-clay-muted dark:text-stadium-400">
                    <Dumbbell className="h-3.5 w-3.5 text-ember-600" />
                    <span>Exercises</span>
                  </div>
                  <p className="mt-1 text-base sm:text-lg font-bold font-display text-clay-ink dark:text-white">
                    {exerciseCount} MOVES
                  </p>
                </div>
                <div className="rounded-2xl bg-white/80 dark:bg-stadium-800/80 p-3 border border-clay-line/70 dark:border-stadium-700">
                  <div className="flex items-center gap-1.5 text-xs text-clay-muted dark:text-stadium-400">
                    <Flame className="h-3.5 w-3.5 text-ember-600" />
                    <span>Target</span>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm font-bold truncate text-clay-ink dark:text-white">
                    {targetLabel}
                  </p>
                </div>
              </div>

              {/* Exercise list preview pills */}
              {exercises.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-clay-muted dark:text-stadium-400">Prescribed Movements:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {exercises.map((name) => (
                      <span
                        key={name}
                        className="inline-flex items-center rounded-xl bg-white/70 dark:bg-stadium-800/70 px-2.5 py-1 text-xs font-semibold text-clay-ink dark:text-stadium-300 border border-clay-line/50 dark:border-stadium-700"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* PROMINENT PRIMARY CTA BUTTON */}
              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <Button3DLink
                  to={completed ? `/m/workout/${workoutDate}/complete` : `/m/workout/${workoutDate}`}
                  size="lg"
                  haptic
                  className="w-full sm:flex-1 text-base sm:text-lg font-bold"
                >
                  {completed ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 mr-1" />
                      Review Completed Workout
                    </>
                  ) : resume ? (
                    <>
                      <Play className="h-5 w-5 mr-1" />
                      Continue Workout
                    </>
                  ) : (
                    <>
                      <Play className="h-5 w-5 mr-1" />
                      Start Workout
                    </>
                  )}
                </Button3DLink>

                <Button3DLink
                  to={`/m/workout/${workoutDate}/overview`}
                  variant="white"
                  size="lg"
                  className="sm:w-auto font-semibold"
                >
                  Inspect Overview & 3D
                </Button3DLink>
              </div>
            </>
          )}
        </div>
      </section>

      {/* WEEKLY WORKOUT PROGRESS */}
      <section aria-labelledby="weekly-progress-heading" className="clay dark:bg-stadium-900 p-6 rounded-[1.75rem] border border-transparent dark:border-stadium-700 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 id="weekly-progress-heading" className="text-lg font-bold tracking-tight text-clay-ink dark:text-white">
              Weekly Workout Progress
            </h3>
            <p className="text-xs text-clay-muted dark:text-stadium-400">
              {t.week.done} of {t.week.planned} planned sessions completed this week
            </p>
          </div>
          <Link to="/m/program" className="text-xs font-bold text-ember-700 dark:text-ember-400 underline underline-offset-4">
            Full Program Path
          </Link>
        </div>

        {/* Day Strip */}
        <div className="grid grid-cols-7 gap-2">
          {t.weekDays.map((day) => {
            const isToday = day.isToday;
            const isDone = day.state === "done";
            const isPartial = day.state === "partial";
            const isPlanned = day.state === "planned";

            return (
              <div
                key={day.date}
                className={`flex flex-col items-center justify-center p-2.5 rounded-2xl border transition-all ${
                  isToday
                    ? "border-ember-500 bg-ember-50 dark:bg-ember-800/40 ring-2 ring-ember-400"
                    : "border-clay-line/70 dark:border-stadium-700 bg-white/70 dark:bg-stadium-800/70"
                }`}
              >
                <span className="text-[0.68rem] font-semibold uppercase text-clay-muted dark:text-stadium-400">
                  {shortWeekday(day.date)}
                </span>
                <span className="text-sm font-bold font-display my-1 text-clay-ink dark:text-white">{day.date.slice(-2)}</span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    isDone
                      ? "bg-mint-500"
                      : isPartial
                      ? "bg-lilac-500"
                      : isPlanned
                      ? "bg-ember-500"
                      : "bg-clay-line dark:bg-stadium-700"
                  }`}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* UPCOMING TRAINER SESSIONS & RECENT WORKOUT HISTORY */}
      <div className="grid sm:grid-cols-2 gap-5">
        <section aria-labelledby="trainer-sessions-heading" className="clay dark:bg-stadium-900 p-5 rounded-[1.75rem] border border-transparent dark:border-stadium-700 space-y-3">
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-ember-600" />
            <h3 id="trainer-sessions-heading" className="text-base font-bold text-clay-ink dark:text-white">
              Trainer-Assigned Sessions
            </h3>
          </div>
          {t.trainerName ? (
            <div className="rounded-2xl bg-clay-canvas dark:bg-stadium-800 p-3.5 space-y-1.5 border border-clay-line/60 dark:border-stadium-700">
              <p className="text-sm font-bold text-clay-ink dark:text-white">Coach {t.trainerName}</p>
              <p className="text-xs text-clay-muted dark:text-stadium-300">
                {t.credits.available > 0
                  ? `${t.credits.available} training credits available this cycle.`
                  : "Personal training plan active and synchronized."}
              </p>
              <Link to="/m/bookings" className="inline-flex text-xs font-bold text-ember-700 dark:text-ember-400 underline underline-offset-4 pt-1">
                Book Trainer Review Session →
              </Link>
            </div>
          ) : (
            <p className="text-xs text-clay-muted dark:text-stadium-400">No personal trainer assigned. Training on general gym track.</p>
          )}
        </section>

        <section aria-labelledby="history-heading" className="clay dark:bg-stadium-900 p-5 rounded-[1.75rem] border border-transparent dark:border-stadium-700 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-ember-600" />
              <h3 id="history-heading" className="text-base font-bold text-clay-ink dark:text-white">Recent History</h3>
            </div>
            <Link to="/m/progress" className="text-xs font-bold text-ember-700 dark:text-ember-400 underline underline-offset-4">
              See All
            </Link>
          </div>

          <div className="space-y-2">
            {program?.weeks && program.weeks.length > 0 ? (
              program.weeks.slice(0, 2).map((w) => (
                <div
                  key={w.weekNumber}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-clay-canvas dark:bg-stadium-800 text-xs border border-clay-line/50 dark:border-stadium-700"
                >
                  <div>
                    <p className="font-bold text-clay-ink dark:text-white">Week {w.weekNumber} • {w.versionName}</p>
                    <p className="text-clay-muted dark:text-stadium-400">{w.done} of {w.workouts} completed</p>
                  </div>
                  <span className="font-display text-sm font-bold text-mint-700 dark:text-mint-400">
                    {Math.round((w.done / (w.workouts || 1)) * 100)}%
                  </span>
                </div>
              ))
            ) : (
              <div className="p-3 rounded-xl bg-clay-canvas dark:bg-stadium-800 text-xs text-clay-muted dark:text-stadium-400">
                Your past workout sessions and volume history will appear here as you log.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function WorkoutHomeSkeleton() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto" role="status" aria-label="Loading workouts">
      <SkeletonCard />
      <SkeletonRows rows={3} />
    </div>
  );
}
