import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Calendar, CheckCircle2, Compass, Dumbbell, Flame, Play, Search, Sparkles, X } from "lucide-react";
import { useToday } from "@/api/hooks";
import { useProgram, useWorkout } from "@/api/memberHooks";
import { listExercises } from "@/api/library";
import { useSession } from "@/app/SessionContext";
import { Button3DLink } from "@/design/Button3D";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard, SkeletonRows } from "@/design/Skeleton";
import type { Exercise } from "@/domain/types";
import { cn } from "@/lib/format";
import { formatWeekdayDate } from "@/lib/when";
import { WorkoutThemeProvider } from "./WorkoutTheme";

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
    <QueryBoundary query={todayQuery} errorTitle="We couldn’t load Discover" skeleton={<WorkoutHomeSkeleton />}>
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
  const { session } = useSession();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Exercise["category"] | "">("");
  const [equipment, setEquipment] = useState("");

  const libraryQuery = useQuery({
    queryKey: ["member-exercise-library", session?.userId, search, category, equipment],
    queryFn: () =>
      listExercises(session, {
        search: search || undefined,
        category: category || undefined,
        equipment: equipment || undefined,
      }),
    enabled: !!session,
  });

  const p = t.plan;
  const isWorkout = p.state === "workout";
  const workoutPlan = isWorkout ? p : null;
  const resume = workoutPlan?.logStatus === "draft";
  const completed = workoutPlan?.logStatus === "completed" || workoutPlan?.logStatus === "partial";
  const workoutDate = workoutPlan?.date || t.today;
  const title = workout?.title ?? workoutPlan?.title ?? (p.state === "rest" ? "Rest day" : "No workout scheduled");
  const minutes = workout?.minutes ?? workoutPlan?.minutes ?? 0;
  const exerciseCount = workout ? workout.exercises.length : (workoutPlan?.exerciseCount ?? 0);
  const exercises = workout ? workout.exercises.map((x) => x.exercise.name) : (workoutPlan?.exercises ?? []);

  const targetMuscles = workout ? Array.from(new Set(workout.exercises.flatMap((x) => x.exercise.muscleGroups))) : [];
  const targetLabel = targetMuscles.length
    ? targetMuscles.slice(0, 2).map((m) => m.charAt(0).toUpperCase() + m.slice(1)).join(" · ")
    : isWorkout
      ? "Full session"
      : "Recovery";

  const hasFilters = Boolean(search || category || equipment);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-w-subtle">Guided 3D Fitness &amp; Movement Library</p>
          <h1 className="text-[1.8rem] font-bold leading-tight tracking-tight text-w-ink lg:text-[2.2rem]">Workout Studio</h1>
        </div>
        <Link
          to="/m/program"
          className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-full border border-w-border bg-w-surface px-4 text-sm font-semibold text-w-ink shadow-sm transition-colors hover:border-w-border-strong hover:bg-w-surface-alt"
        >
          View full program
          <ArrowRight className="h-4 w-4 text-w-accent-fg" aria-hidden="true" />
        </Link>
      </header>

      {/* Assigned by Coach vs Discoverable Library */}
      <section aria-labelledby="assigned-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="assigned-heading" className="text-xs font-semibold uppercase tracking-[0.08em] text-w-subtle">
            Assigned for you · {formatWeekdayDate(t.today)}
          </h2>
          {t.trainerName && <span className="text-xs font-medium text-w-muted">Coach {t.trainerName.split(" ")[0]}</span>}
        </div>

        {isWorkout ? (
          <div className="w-card overflow-hidden">
            <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <div className="bg-[#1B1917] p-6 text-[#F5F0E6] sm:p-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 text-xs font-semibold text-[#F29561]">
                    <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" />
                    {targetLabel}
                  </span>
                  {completed && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-w-sage-soft px-2.5 py-1 text-xs font-semibold text-w-sage-fg">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Completed
                    </span>
                  )}
                </div>
                <h3 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-[1.75rem]">{title}</h3>
                <p className="mt-1.5 text-sm text-[#B4ABA0]">
                  {exerciseCount} exercises · ~{minutes} min
                  {program?.current ? ` · ${program.current.name}` : ""}
                </p>
                {exercises.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {exercises.slice(0, 4).map((name) => (
                      <span key={name} className="rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-[#F5F0E6]">
                        {name}
                      </span>
                    ))}
                    {exercises.length > 4 && (
                      <span className="rounded-lg border border-dashed border-white/15 px-2.5 py-1 text-xs font-semibold text-[#C9AC79]">
                        +{exercises.length - 4} more
                      </span>
                    )}
                  </div>
                )}
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                  <Button3DLink to={`/m/workout/${workoutDate}`} size="lg" haptic className="flex-1">
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    {completed ? "Review session" : resume ? "Continue workout" : "Start workout"}
                  </Button3DLink>
                  <Button3DLink to={`/m/workout/${workoutDate}/overview`} variant="white" size="lg" className="sm:w-auto">
                    3D Overview
                  </Button3DLink>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 border-t border-w-border bg-w-surface p-6 lg:border-l lg:border-t-0">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.08em] text-w-subtle">Weekly rhythm</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-w-accent-fg">
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.streakWeeks}-week streak
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {t.weekDays.map((d) => (
                      <Link
                        key={d.date}
                        to={`/m/program?date=${d.date}`}
                        className={cn(
                          "flex min-h-[2.75rem] flex-col items-center justify-center rounded-xl border text-[11px] font-semibold transition-colors",
                          d.state === "done"
                            ? "border-w-sage/40 bg-w-sage-soft text-w-sage-fg"
                            : d.isToday
                              ? "border-w-accent bg-w-accent-soft text-w-accent-fg"
                              : "border-w-border bg-w-surface-alt/60 text-w-muted hover:border-w-border-strong",
                        )}
                      >
                        {shortWeekday(d.date)}
                      </Link>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-w-muted">
                  Assigned sessions follow your coach’s progression. Explore any movement below for 3D form cues anytime.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-w-lavender-fg">{p.state === "rest" ? "Recovery day" : "No workout today"}</p>
              <h3 className="text-xl font-bold text-w-ink">{title}</h3>
              <p className="text-sm text-w-muted">
                {p.state === "rest" && p.next
                  ? `Next assigned workout: ${formatWeekdayDate(p.next.date)} — ${p.next.title}.`
                  : "Browse the 3D Exercise Library below to preview technique and cues."}
              </p>
            </div>
            <Link
              to="/m/program"
              className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-full border border-w-border bg-w-surface-alt px-4 text-sm font-semibold text-w-ink hover:border-w-border-strong"
            >
              <Calendar className="h-4 w-4 text-w-accent-fg" aria-hidden="true" />
              Open schedule
            </Link>
          </div>
        )}
      </section>

      {/* Discoverable 3D Exercise Library */}
      <section aria-labelledby="library-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="library-heading" className="flex items-center gap-2 text-xl font-bold tracking-tight text-w-ink">
              <Compass className="h-5 w-5 text-w-accent-fg" aria-hidden="true" />
              3D Exercise Library
            </h2>
            <p className="text-sm text-w-muted">
              Search movements, filter by category or equipment, and inspect interactive 3D demonstrations.
            </p>
          </div>
          {libraryQuery.data && (
            <span className="text-xs font-semibold text-w-subtle tabular">
              {libraryQuery.data.rows.length} of {libraryQuery.data.total} exercises
            </span>
          )}
        </div>

        {/* Search & Filters */}
        <div className="w-card space-y-3 p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search exercises</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-w-muted" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by exercise, muscle, or equipment..."
                className="min-h-[2.75rem] w-full rounded-xl border border-w-border bg-w-surface-alt pl-10 pr-4 text-sm text-w-ink placeholder:text-w-subtle focus:border-w-accent focus:outline-none"
              />
            </label>
            {libraryQuery.data && libraryQuery.data.facets.equipment.length > 0 && (
              <label className="sm:w-52">
                <span className="sr-only">Filter by equipment</span>
                <select
                  value={equipment}
                  onChange={(e) => setEquipment(e.target.value)}
                  className="min-h-[2.75rem] w-full rounded-xl border border-w-border bg-w-surface-alt px-3 text-sm font-medium text-w-ink focus:border-w-accent focus:outline-none"
                >
                  <option value="" className="bg-w-surface text-w-ink">All equipment</option>
                  {libraryQuery.data.facets.equipment.map((eq) => (
                    <option key={eq.value} value={eq.value} className="bg-w-surface text-w-ink">
                      {eq.value} ({eq.count})
                    </option>
                  ))}
                </select>
              </label>
            )}
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("");
                  setEquipment("");
                }}
                className="inline-flex min-h-[2.75rem] items-center justify-center gap-1.5 rounded-xl border border-w-border bg-w-surface px-3.5 text-sm font-semibold text-w-ink hover:bg-w-surface-alt"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Clear
              </button>
            )}
          </div>

          {libraryQuery.data && libraryQuery.data.facets.categories.length > 0 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Exercise category">
              <button
                type="button"
                onClick={() => setCategory("")}
                aria-pressed={category === ""}
                className={cn(
                  "min-h-[2.75rem] rounded-full border px-4 text-xs font-semibold capitalize transition-colors",
                  category === ""
                    ? "border-w-ink bg-w-ink text-w-canvas"
                    : "border-w-border bg-w-surface text-w-muted hover:border-w-border-strong hover:text-w-ink",
                )}
              >
                All
              </button>
              {libraryQuery.data.facets.categories.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategory(c.value as Exercise["category"])}
                  aria-pressed={category === c.value}
                  className={cn(
                    "min-h-[2.75rem] rounded-full border px-4 text-xs font-semibold capitalize transition-colors",
                    category === c.value
                      ? "border-w-ink bg-w-ink text-w-canvas"
                      : "border-w-border bg-w-surface text-w-muted hover:border-w-border-strong hover:text-w-ink",
                  )}
                >
                  {c.value} ({c.count})
                </button>
              ))}
            </div>
          )}
        </div>

        <QueryBoundary query={libraryQuery} errorTitle="We couldn’t load exercises" skeleton={<SkeletonRows rows={4} />}>
          {(lib) =>
            lib.rows.length === 0 ? (
              <div className="w-card p-8 text-center">
                <p className="font-bold text-w-ink">No matching exercises</p>
                <p className="mt-1 text-sm text-w-muted">Try a different search term or clear your active filters.</p>
              </div>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Discoverable exercises">
                {lib.rows.map((ex) => (
                  <li key={ex.id} className="w-card flex flex-col justify-between gap-4 p-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex rounded-full bg-w-surface-alt px-2.5 py-0.5 text-[11px] font-semibold capitalize text-w-muted">
                          {ex.category}
                        </span>
                        {ex.own && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-w-champagne-soft px-2 py-0.5 text-[11px] font-semibold text-w-champagne-fg">
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            Gym
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2.5 font-bold text-w-ink">{ex.name}</h3>
                      <p className="mt-1 text-xs capitalize text-w-muted">
                        {ex.muscleGroups.join(", ")}
                        {ex.equipment.length ? ` · ${ex.equipment.join(", ")}` : ""}
                      </p>
                    </div>
                    <Link
                      to={`/m/workout/learn/${ex.id}`}
                      className="inline-flex min-h-[2.75rem] items-center justify-center gap-2 rounded-xl border border-w-border bg-w-surface-alt px-3 text-xs font-semibold text-w-ink transition-colors hover:border-w-border-strong"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-w-accent-fg" aria-hidden="true" />
                      3D Demo &amp; Cues
                    </Link>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryBoundary>
      </section>
    </div>
  );
}

function WorkoutHomeSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading Discover">
      <SkeletonCard />
      <SkeletonRows rows={4} />
    </div>
  );
}
