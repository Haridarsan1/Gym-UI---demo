import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronRight, Play, Search, X } from "lucide-react";
import { useToday } from "@/api/hooks";
import { listExercises } from "@/api/library";
import { useSession } from "@/app/SessionContext";
import { CategoryChip, GROUP_STYLE } from "@/design/CategoryChip";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard, SkeletonRows } from "@/design/Skeleton";
import { EXERCISE_GROUPS, GROUP_WORDS, exerciseGroup, groupCounts, type ExerciseGroup } from "@/domain/exerciseGroups";
import { cn } from "@/lib/format";
import { WorkoutThemeProvider } from "./WorkoutTheme";

const FIRST = 12;

export default function WorkoutHome() {
  return (
    <WorkoutThemeProvider>
      <ExercisesScreen />
    </WorkoutThemeProvider>
  );
}

/** Exercises: four kinds as tiles, a search box, and the exercises under them. Each opens its 3D demonstration. */
function ExercisesScreen() {
  const { session } = useSession();
  const today = useToday().data;
  const [params, setParams] = useSearchParams();
  const asked = params.get("category");
  const group = EXERCISE_GROUPS.find((g) => g === asked) ?? null;
  const [search, setSearch] = useState("");
  const [all, setAll] = useState(false);

  // The whole library once; the search, the kind and “See all” are worked out here so the tile counts do not change as you type.
  const library = useQuery({ queryKey: ["member-exercise-library", session?.userId], queryFn: () => listExercises(session, {}), enabled: !!session });

  const pick = (g: ExerciseGroup | null) => {
    if (g) params.set("category", g);
    else params.delete("category");
    setParams(params, { replace: true });
    setAll(false);
  };
  const workout = today?.plan.state === "workout" && today.plan.logStatus !== "completed" && today.plan.logStatus !== "partial" && today.plan.logStatus !== "skipped" ? today.plan : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[1.8rem] font-bold leading-tight tracking-tight text-w-ink lg:text-[2.2rem]">Exercises</h1>
        <Link to="/m/program" className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-full border border-w-border bg-w-surface px-4 text-sm font-semibold text-w-ink shadow-sm transition-colors hover:border-w-border-strong hover:bg-w-surface-alt">
          View your plan
          <ArrowRight className="h-4 w-4 text-w-accent-fg" aria-hidden="true" />
        </Link>
      </header>

      {workout && (
        <Link to={`/m/workout/${workout.date}`} className="flex min-h-[3.25rem] items-center gap-3 rounded-2xl border border-w-border bg-w-surface px-4 py-2.5 shadow-sm transition-colors hover:bg-w-surface-alt">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-w-surface-alt text-w-ink"><Play className="h-4 w-4 fill-current" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold text-w-ink">Today: {workout.title}</span>
            <span className="block text-sm text-w-muted">{workout.logStatus === "draft" ? "Continue workout" : "Start workout"}</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-w-subtle" aria-hidden="true" />
        </Link>
      )}

      <QueryBoundary query={library} errorTitle="We couldn’t load exercises" skeleton={<ExercisesSkeleton />}>
        {(lib) => {
          const q = search.trim().toLowerCase();
          const matches = lib.rows.filter((e) => !q || e.name.toLowerCase().includes(q) || e.muscleGroups.some((m) => m.includes(q)) || e.equipment.some((m) => m.includes(q)));
          const shown = group ? matches.filter((e) => exerciseGroup(e.category) === group) : matches;
          const rows = all ? shown : shown.slice(0, FIRST);
          const tiles = groupCounts(lib.rows.map((e) => e.category));
          return (
            <>
              <label className="relative block">
                <span className="sr-only">Search exercises</span>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-w-muted" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setAll(false); }}
                  placeholder="Search by name, muscle or equipment"
                  className="min-h-[2.75rem] w-full rounded-xl border border-w-border bg-w-surface pl-10 pr-4 text-sm text-w-ink placeholder:text-w-subtle focus:border-w-accent focus:outline-none"
                />
              </label>

              <div role="group" aria-label="Kind of exercise" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {tiles.map(({ group: g, count }) => {
                  const { chip, Icon } = GROUP_STYLE[g];
                  const on = group === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={on}
                      onClick={() => pick(on ? null : g)}
                      className={cn("flex min-h-[5.5rem] flex-col items-start justify-between rounded-2xl border p-4 text-left transition-colors", on ? "border-w-ink bg-w-surface shadow-md" : "border-w-border bg-w-surface hover:border-w-border-strong hover:bg-w-surface-alt")}
                    >
                      <span className={cn("grid h-9 w-9 place-items-center rounded-xl", chip)}><Icon className="h-4 w-4" aria-hidden="true" /></span>
                      <span>
                        <span className="block font-bold text-w-ink">{GROUP_WORDS[g]}</span>
                        <span className="block text-sm text-w-muted tabular">{count} exercises</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <section aria-label="Exercises" className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold tracking-tight text-w-ink">{group ? GROUP_WORDS[group] : "All exercises"}</h2>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-w-muted tabular">{shown.length}</span>
                    {(group || q) && (
                      <button type="button" onClick={() => { setSearch(""); pick(null); }} className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full border border-w-border bg-w-surface px-3.5 text-sm font-semibold text-w-ink hover:bg-w-surface-alt">
                        <X className="h-4 w-4" aria-hidden="true" />
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                {shown.length === 0 ? (
                  <div className="w-card p-6 text-center">
                    <p className="font-bold text-w-ink">No exercises found</p>
                    <p className="mt-1 text-sm text-w-muted">Try another word, or clear the search.</p>
                  </div>
                ) : (
                  <>
                    <ul className="grid gap-2 lg:grid-cols-2 lg:gap-3">
                      {rows.map((ex) => (
                        <li key={ex.id} className="w-card overflow-hidden p-0">
                          <Link to={`/m/workout/learn/${ex.id}`} className="flex min-h-[3.5rem] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-w-surface-alt">
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-semibold text-w-ink">{ex.name}</span>
                              <span className="block truncate text-sm capitalize text-w-muted">{ex.muscleGroups.join(", ")}</span>
                            </span>
                            <CategoryChip category={ex.category} />
                            <ChevronRight className="h-4 w-4 shrink-0 text-w-subtle" aria-hidden="true" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {shown.length > FIRST && (
                      <button type="button" onClick={() => setAll(!all)} className="min-h-[2.75rem] font-semibold text-w-ink underline underline-offset-4">
                        {all ? "Show fewer" : `See all ${shown.length}`}
                      </button>
                    )}
                  </>
                )}
              </section>
            </>
          );
        }}
      </QueryBoundary>
    </div>
  );
}

function ExercisesSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading Exercises">
      <SkeletonCard />
      <SkeletonRows rows={4} />
    </div>
  );
}
