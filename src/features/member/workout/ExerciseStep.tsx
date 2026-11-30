import { useRef, useState } from "react";
import { Check, Repeat, BookOpen } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import type { WorkoutExercise } from "@/api";
import type { LoggedExercise, LoggedSet } from "@/domain/types";
import { describeSet, describeTarget } from "@/domain/workout";
import { HowTo } from "@/features/member/workout/ExerciseInfo";
import { SetForm } from "@/features/member/workout/SetForm";
import { SwapSheet } from "@/features/member/workout/SwapSheet";
import { ExerciseViewer } from "./ExerciseViewer";
import { getExerciseMetadata } from "./exerciseLibrary";

const SECTION = { warmup: "Warm-up", main: "Main set", cooldown: "Cool-down" } as const;

export interface StepActions {
  onLog: (set: LoggedSet) => void;
  onSkip: (setNumber: number) => void;
  onClear: (setNumber: number) => void;
  onSwap: (exerciseId: string) => void;
}

/**
 * One exercise: what to do, the target, compact 3D demonstration, and a row per set.
 * The first set still to do is open with its target filled in.
 */
export function ExerciseStep({
  x,
  entry,
  actions,
  headingId = "exercise-name",
}: {
  x: WorkoutExercise;
  entry: LoggedExercise;
  actions: StepActions;
  headingId?: string;
}) {
  const { date } = useParams<{ date?: string }>();
  const p = x.prescription;
  const [chosen, setChosen] = useState<number | null>(null);
  const [swapping, setSwapping] = useState(false);
  const afterLogging = useRef(false);
  const logged = (n: number) => entry.sets.find((s) => s.setNumber === n);
  const sets = Array.from({ length: p.sets }, (_, i) => i + 1);
  const firstOpen = sets.find((n) => !logged(n));
  const active = chosen ?? firstOpen ?? null;

  const swapped = entry.substitutionFor ? x.alternatives.find((a) => a.id === entry.exerciseId) : undefined;
  const shown = swapped ?? x.exercise;
  const done = sets.filter((n) => logged(n)).length;

  const meta = getExerciseMetadata(shown.id, shown.name);
  const learnUrl = date ? `/m/workout/${date}/learn/${shown.id}` : `/m/workout/learn/${shown.id}`;

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-clay-muted dark:text-stadium-300">{SECTION[p.section]}</p>
          <h2 id={headingId} tabIndex={-1} className="mt-1 text-[1.7rem] font-bold leading-tight tracking-tight text-clay-ink dark:text-clay-canvas focus:outline-none">
            {shown.name}
          </h2>
          {swapped && <p className="text-sm font-semibold text-lilac-700 dark:text-lilac-300">Instead of {x.exercise.name}</p>}
          <p className="mt-1 text-clay-muted dark:text-stadium-300">Target: {describeTarget(p)}</p>
          {swapped && <p className="text-sm text-clay-muted dark:text-stadium-300">Your sets are saved against {x.exercise.name}.</p>}
        </div>

        <Link
          to={learnUrl}
          className="inline-flex items-center gap-1.5 rounded-xl bg-clay-canvas dark:bg-stadium-800 px-3 py-1.5 text-xs font-bold text-ember-700 dark:text-ember-300 border border-clay-line dark:border-stadium-700 hover:bg-clay-peach dark:hover:bg-stadium-700 transition-colors shrink-0 mt-2"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>3D Form</span>
        </Link>
      </div>

      {/* COMPACT 3D DEMONSTRATION VIEWER */}
      <div className="w-full h-56 sm:h-64 rounded-2xl overflow-hidden border border-clay-line/80 shadow-2xs">
        <ExerciseViewer
          exerciseId={shown.id}
          animationKey={meta.animationKey}
          cameraAngle="three_quarter"
          speed={1}
          isLearningMode={false}
          compact={true}
          className="h-full w-full"
        />
      </div>

      <HowTo exercise={shown} cue={p.cues} defaultOpen={false} />

      {x.alternatives.length > 0 && (
        <button
          type="button"
          onClick={() => setSwapping(true)}
          className="inline-flex min-h-[2.75rem] items-center gap-2 font-semibold text-ember-700 underline underline-offset-4"
        >
          <Repeat className="h-4 w-4" aria-hidden="true" />
          Swap exercise
        </button>
      )}

      <ol className="space-y-2" aria-label={`Sets, ${done} of ${p.sets} logged`}>
        {sets.map((n) => {
          const s = logged(n);
          if (n === active) {
            return (
              <li key={n}>
                <SetForm
                  key={`${n}-${s ? "edit" : "new"}`}
                  p={p}
                  setNumber={n}
                  initial={s}
                  scrollIntoView={afterLogging.current}
                  last={x.last}
                  substituted={!!entry.substitutionFor}
                  onLog={(set) => {
                    afterLogging.current = true;
                    setChosen(null);
                    actions.onLog(set);
                  }}
                  onSkip={() => {
                    afterLogging.current = true;
                    setChosen(null);
                    actions.onSkip(n);
                  }}
                  onCancel={() => setChosen(null)}
                />
              </li>
            );
          }
          return (
            <li key={n} className="clay-flat flex min-h-[3.5rem] items-center justify-between gap-3 px-4 py-2">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                    s && !s.skipped ? "bg-mint-300 text-[#06301f]" : "bg-clay-line text-clay-muted"
                  }`}
                >
                  {s && !s.skipped ? <Check className="h-4 w-4" /> : n}
                </span>
                <div className="min-w-0">
                  <p className="font-bold">Set {n}</p>
                  <p className="truncate text-sm text-clay-muted">
                    {s
                      ? s.skipped
                        ? "Skipped"
                        : `${describeSet(s)}${s.asPrescribed ? ", as prescribed" : ""}`
                      : `Target ${describeTarget({ ...p, sets: 1, restSec: undefined })}`}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                {s && !s.skipped && (
                  <button
                    type="button"
                    onClick={() => actions.onClear(n)}
                    className="min-h-[2.75rem] px-2 text-sm font-semibold text-clay-muted hover:text-clay-ink"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setChosen(n)}
                  className="min-h-[2.75rem] px-2 text-sm font-bold text-ember-700 underline underline-offset-4"
                >
                  {s ? "Change" : "Log"}
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      <SwapSheet
        open={swapping}
        original={x.exercise}
        current={shown.id}
        alternatives={x.alternatives}
        hasLoggedSets={entry.sets.length > 0}
        onPick={(id) => {
          setSwapping(false);
          actions.onSwap(id);
        }}
        onClose={() => setSwapping(false)}
      />
    </section>
  );
}
