import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Box, ChevronLeft, X, Pause, AlertTriangle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useSubmitWorkout } from "@/api/memberHooks";
import type { WorkoutView } from "@/api/workout";
import { Button3D } from "@/design/Button3D";
import type { LoggedExercise, LoggedSet } from "@/domain/types";
import { clearSet, entryFor, logSet, progress, restAfter, skipSet, substituteExercise, targetReps } from "@/domain/workout";
import { ExerciseStep } from "@/features/member/workout/ExerciseStep";
import { FinishSheet, type FinishDetails } from "@/features/member/workout/FinishSheet";
import { ExerciseList } from "@/features/member/workout/ExerciseList";
import { MEDIA, useMediaQuery } from "@/design/useMediaQuery";
import { useShortcut } from "@/design/useShortcut";
import { RestRecoveryView } from "@/features/member/workout/RestRecoveryView";
import { useAutosave } from "@/features/member/workout/useAutosave";
import { Sheet } from "@/design/Sheet";

interface Rest {
  id: number;
  endsAt: number;
  total: number;
  upcomingExerciseName: string;
  nextSetNumber: number;
  totalSets: number;
  targetWeight?: number;
  targetReps?: number;
}

function restStorageKey(date: string) {
  return `ember.workout.rest.${date}`;
}

function loadSavedRest(date: string): Rest | null {
  try {
    const raw = sessionStorage.getItem(restStorageKey(date));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Rest;
    if (typeof parsed?.endsAt === "number" && parsed.endsAt > Date.now() - 60_000) {
      return parsed;
    }
    sessionStorage.removeItem(restStorageKey(date));
  } catch {
    // Ignore storage errors
  }
  return null;
}

function startingStep(view: WorkoutView): number {
  if (view.status === "none" || !view.entries.some((e) => e.sets.length)) return 0;
  const i = view.exercises.findIndex((x) => {
    const e = entryFor(view.entries, x.prescription);
    return x.prescription.section === "main" && (e?.sets.length ?? 0) < x.prescription.sets;
  });
  return i < 0 ? view.exercises.length - 1 : i;
}

/** Logging a workout: 3D visual demonstration, set-by-set logging, rest & recovery, autosave drafts, and safe final submit (W03, T05). */
export function Session({ view }: { view: WorkoutView }) {
  const navigate = useNavigate();
  const submit = useSubmitWorkout();
  const [entries, setEntries] = useState<LoggedExercise[]>(view.entries);
  const [step, setStep] = useState(() => startingStep(view));
  const [rest, setRest] = useState<Rest | null>(() => loadSavedRest(view.date));
  const [finishing, setFinishing] = useState(false);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [skipConfirm, setSkipConfirm] = useState(false);
  const autosave = useAutosave(view.date, view.idempotencyKey);
  const desktop = useMediaQuery(MEDIA.desktop);
  const heading = useRef<HTMLDivElement>(null);
  const restId = useRef(rest?.id ?? 0);

  const paused = pausedAt !== null;

  // Persist rest timer across refreshes
  useEffect(() => {
    try {
      if (rest) {
        sessionStorage.setItem(restStorageKey(view.date), JSON.stringify(rest));
      } else {
        sessionStorage.removeItem(restStorageKey(view.date));
      }
    } catch {
      // Ignore storage errors
    }
  }, [rest, view.date]);

  const day = useMemo(() => ({ prescriptions: view.exercises.map((x) => x.prescription) }), [view.exercises]);
  const x = view.exercises[step]!;
  const entry = entryFor(entries, x.prescription)!;
  const total = view.exercises.length;
  const p = progress(day, entries);
  const handled = p.done + p.skipped;

  useEffect(() => {
    window.scrollTo({ top: 0 });
    heading.current?.querySelector<HTMLElement>("#exercise-name")?.focus({ preventScroll: true });
  }, [step]);

  const change = useCallback(
    (next: LoggedExercise[]) => {
      setEntries(next);
      autosave.schedule(next);
    },
    [autosave]
  );

  const startRest = (seconds: number, nextEntries: LoggedExercise[]) => {
    if (seconds <= 0) return;
    const currentEntry = entryFor(nextEntries, x.prescription);
    const loggedCount = currentEntry?.sets.length ?? 0;
    const isExerciseDone = loggedCount >= x.prescription.sets;
    const nextEx = isExerciseDone && step < total - 1 ? view.exercises[step + 1] : x;
    const nextSet = isExerciseDone ? 1 : Math.min(x.prescription.sets, loggedCount + 1);

    setRest({
      id: ++restId.current,
      endsAt: Date.now() + seconds * 1000,
      total: seconds,
      upcomingExerciseName: nextEx?.exercise.name ?? x.exercise.name,
      nextSetNumber: nextSet,
      totalSets: nextEx?.prescription.sets ?? x.prescription.sets,
      targetWeight: nextEx?.prescription.loadKg,
      targetReps: nextEx ? targetReps(nextEx.prescription) : undefined,
    });
  };

  const actions = {
    onLog: (set: LoggedSet) => {
      const next = logSet(entries, x.prescription, set);
      change(next);
      startRest(restAfter(x.prescription, progress(day, next).open === 0), next);
    },
    onSkip: (n: number) => change(skipSet(entries, x.prescription, n)),
    onClear: (n: number) => change(clearSet(entries, x.prescription, n)),
    onSwap: (id: string) => change(substituteExercise(entries, x.prescription, id)),
  };

  const handlePause = () => {
    setPausedAt(Date.now());
  };

  const handleResume = () => {
    if (pausedAt !== null && rest) {
      const pausedDuration = Math.max(0, Date.now() - pausedAt);
      setRest({ ...rest, endsAt: rest.endsAt + pausedDuration });
    }
    setPausedAt(null);
  };

  const handleSkipCurrentExercise = () => {
    let next = [...entries];
    for (let s = 1; s <= x.prescription.sets; s++) {
      if (!entry.sets.some((ls) => ls.setNumber === s)) {
        next = skipSet(next, x.prescription, s);
      }
    }
    change(next);
    setSkipConfirm(false);
    if (step < total - 1) {
      setStep(step + 1);
    } else {
      setFinishing(true);
    }
  };

  const finish = async (d: FinishDetails) => {
    await autosave.flush();
    try {
      const r = await submit.mutateAsync({
        date: view.date,
        entries,
        idempotencyKey: view.idempotencyKey,
        notes: d.notes,
      });
      setRest(null);
      navigate(`/m/workout/${r.date}/complete`, { replace: true, state: { celebrate: true } });
    } catch {
      // Error displayed in FinishSheet
    }
  };

  const last = step === total - 1;
  useShortcut("n", () => !last && setStep(step + 1));
  useShortcut("b", () => step > 0 && setStep(step - 1));

  const timer = rest ? (
    <RestRecoveryView
      key={rest.id}
      endsAt={rest.endsAt}
      total={rest.total}
      paused={paused}
      upcomingExerciseName={rest.upcomingExerciseName}
      nextSetNumber={rest.nextSetNumber}
      totalSets={rest.totalSets}
      targetWeight={rest.targetWeight}
      targetReps={rest.targetReps}
      compact={!desktop}
      onAdd15={() => setRest({ ...rest, endsAt: rest.endsAt + 15 * 1000, total: rest.total + 15 })}
      onSkip={() => setRest(null)}
    />
  ) : null;

  const buttons = (
    <div className="clay dark:bg-stadium-900 flex items-center gap-2.5 !rounded-3xl p-2 shadow-sm">
      <Button3D
        variant="white"
        disabled={step === 0}
        aria-label="Back to previous exercise"
        onClick={() => setStep(step - 1)}
        className="!px-4 font-bold"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        Back
      </Button3D>

      <button
        type="button"
        onClick={() => setSkipConfirm(true)}
        className="px-2 text-xs font-semibold text-clay-muted dark:text-stadium-300 hover:text-ember-700 transition-colors"
        aria-label="Skip this exercise"
      >
        Skip Move
      </button>

      {last ? (
        <Button3D variant="mint" size="lg" haptic onClick={() => setFinishing(true)} className="flex-1 font-bold">
          Finish workout
        </Button3D>
      ) : (
        <Button3D size="lg" onClick={() => setStep(step + 1)} className="flex-1 font-bold">
          Next exercise
        </Button3D>
      )}
    </div>
  );

  return (
    <div className={desktop ? "pb-12" : rest ? "pb-56" : "pb-28"}>
      {/* Top Sticky Gym Bar */}
      <div className="sticky top-0 z-20 -mx-4 border-b border-clay-line dark:border-stadium-800 bg-clay-canvas/95 dark:bg-stadium-950/95 px-4 pb-3 pt-2 backdrop-blur sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 -ml-2">
            <Link
              to="/m"
              aria-label="Leave workout. Your sets are saved."
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-clay-muted dark:text-stadium-300 hover:bg-clay-lavender dark:hover:bg-stadium-800 transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handlePause}
              aria-label="Pause workout"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-clay-muted dark:text-stadium-300 hover:bg-clay-lavender dark:hover:bg-stadium-800 transition-colors"
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
            </button>
            <Link
              to={`/m/workout/${view.date}/overview`}
              aria-label="3D overview"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-clay-muted dark:text-stadium-300 hover:bg-clay-lavender dark:hover:bg-stadium-800 transition-colors"
            >
              <Box className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-sm font-bold text-clay-ink dark:text-white">{view.title}</p>
            <p className="text-xs text-clay-muted dark:text-stadium-400" aria-live="polite">
              Exercise {step + 1} of {total},{" "}
              {autosave.state === "saving"
                ? "Saving…"
                : autosave.state === "error"
                ? "Not saved yet"
                : autosave.state === "saved"
                ? "Saved"
                : "Sets save as you go"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setFinishing(true)}
            className="min-h-[2.75rem] cursor-pointer px-2 font-bold text-ember-700 dark:text-ember-400 underline underline-offset-4 text-sm"
          >
            Finish
          </button>
        </div>

        {/* Progress Bar */}
        <div
          role="progressbar"
          aria-label="Sets handled"
          aria-valuemin={0}
          aria-valuemax={p.total}
          aria-valuenow={handled}
          aria-valuetext={`${handled} of ${p.total} sets`}
          className="mt-2 h-2 overflow-hidden rounded-full bg-clay-line dark:bg-stadium-800"
        >
          <div
            className="h-full rounded-full bg-mint-500 transition-[width] duration-300"
            style={{ width: `${p.total ? (handled / p.total) * 100 : 0}%` }}
          />
        </div>

        {autosave.state === "error" && (
          <p role="alert" className="mt-2 text-sm text-status-danger-fg">
            We couldn’t save your sets just now.{" "}
            <button
              type="button"
              className="font-bold underline underline-offset-4"
              onClick={() => autosave.schedule(entries)}
            >
              Try again
            </button>
          </p>
        )}
      </div>

      {/* 3-Zone Desktop Grid or Clean Mobile Flow */}
      <div className="pt-5 md:grid md:grid-cols-[14rem_minmax(0,1fr)] md:gap-8 lg:grid-cols-[15rem_minmax(0,1fr)_19rem]">
        <aside className="hidden md:block">
          <div className="sticky top-24">
            <ExerciseList exercises={view.exercises} entries={entries} step={step} onPick={setStep} />
          </div>
        </aside>

        <div ref={heading} className="min-w-0 md:max-w-2xl">
          <ExerciseStep key={x.prescription.order} x={x} entry={entry} actions={actions} />
          {desktop && <div className="mt-6">{buttons}</div>}
        </div>

        {desktop && (
          <aside aria-label="Rest" className="sticky top-24 self-start space-y-4">
            {timer ?? (
              <div className="clay-flat dark:bg-stadium-900 p-4 text-sm text-clay-muted dark:text-stadium-300">
                <p className="font-semibold text-clay-ink dark:text-white">Rest timer</p>
                <p className="mt-1">Starts automatically when you log a set.</p>
              </div>
            )}
            <div className="clay-flat dark:bg-stadium-900 p-4 text-xs text-clay-muted dark:text-stadium-400 space-y-1">
              <p className="font-bold text-clay-ink dark:text-white">Session Controls</p>
              <p>
                Shortcuts: Press <kbd className="px-1.5 py-0.5 rounded bg-clay-canvas dark:bg-stadium-800 border font-mono">n</kbd> for next,{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-clay-canvas dark:bg-stadium-800 border font-mono">b</kbd> for back.
              </p>
            </div>
          </aside>
        )}
      </div>

      {/* Mobile Bottom Fixed Controls */}
      {!desktop && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]">
          <div className="mx-auto max-w-md space-y-2">
            {timer}
            {buttons}
          </div>
        </div>
      )}

      {/* Pause Confirmation Sheet */}
      <Sheet open={paused} onClose={handleResume} label="Workout Paused" kind="confirm">
        <div className="p-4 space-y-4">
          <p className="text-sm text-clay-muted dark:text-stadium-300 leading-relaxed">
            Your workout progress is continuously saved to your device. You can safely step away or resume at any time.
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <Button3D onClick={handleResume} className="w-full font-bold">
              Resume Workout
            </Button3D>
            <Button3D
              variant="white"
              onClick={async () => {
                await autosave.flush();
                navigate("/m");
              }}
              className="w-full font-semibold"
            >
              Exit to Dashboard (Draft Saved)
            </Button3D>
          </div>
        </div>
      </Sheet>

      {/* Skip Exercise Confirmation Sheet */}
      <Sheet open={skipConfirm} onClose={() => setSkipConfirm(false)} label="Skip This Exercise?" kind="confirm">
        <div className="p-4 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-6 w-6 text-ember-600 shrink-0 mt-0.5" />
            <p className="text-sm text-clay-ink dark:text-white leading-relaxed">
              Are you sure you want to skip <strong>{x.exercise.name}</strong>? Any unfinished sets will be recorded as skipped.
            </p>
          </div>
          <div className="flex gap-3 pt-2">
            <Button3D variant="white" onClick={() => setSkipConfirm(false)} className="flex-1">
              Cancel
            </Button3D>
            <Button3D variant="ember" onClick={handleSkipCurrentExercise} className="flex-1">
              Skip Movement
            </Button3D>
          </div>
        </div>
      </Sheet>

      {/* Finish Workout Sheet */}
      <FinishSheet
        open={finishing}
        progress={p}
        pending={submit.isPending}
        error={submit.error}
        onSubmit={(d) => void finish(d)}
        onClose={() => {
          submit.reset();
          setFinishing(false);
        }}
      />
    </div>
  );
}
