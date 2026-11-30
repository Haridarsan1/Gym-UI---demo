import { useEffect, useState, useRef } from "react";
import { Plus, SkipForward, Volume2, VolumeX, Wind, Sparkles, Maximize2, Minimize2 } from "lucide-react";
import { Button3D } from "@/design/Button3D";
import { haptic } from "@/design/haptics";

interface RestRecoveryProps {
  endsAt: number;
  total: number;
  paused?: boolean;
  upcomingExerciseName: string;
  nextSetNumber: number;
  totalSets: number;
  targetWeight?: number;
  targetReps?: number | string;
  compact?: boolean;
  onAdd15: () => void;
  onSkip: () => void;
}

const formatClock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function RestRecoveryView({
  endsAt,
  total,
  paused = false,
  upcomingExerciseName,
  nextSetNumber,
  totalSets,
  targetWeight,
  targetReps,
  compact = false,
  onAdd15,
  onSkip,
}: RestRecoveryProps) {
  const [now, setNow] = useState(() => Date.now());
  const [expanded, setExpanded] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const notifiedRef = useRef(false);

  // Reset notification flag when endsAt moves into the future (e.g. +15s)
  useEffect(() => {
    if (endsAt > Date.now()) {
      notifiedRef.current = false;
    }
  }, [endsAt]);

  useEffect(() => {
    if (paused) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [endsAt, paused]);

  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const over = remaining === 0;

  useEffect(() => {
    if (over && !notifiedRef.current) {
      notifiedRef.current = true;
      haptic([40, 60, 40]);
      if (audioEnabled) {
        try {
          const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const ctx = audioContextRef.current || new AudioCtx();
          audioContextRef.current = ctx;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(587.33, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3);
          gain.gain.setValueAtTime(0.15, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.6);
        } catch {
          // Audio autoplay blocked or unsupported
        }
      }
    }
  }, [over, audioEnabled]);

  const progressPercent = total > 0 ? Math.max(0, Math.min(100, ((endsAt - now) / (total * 1000)) * 100)) : 0;
  const timeFormatted = formatClock(remaining);

  if (compact && !expanded) {
    return (
      <section aria-label="Rest timer" className="clay overflow-hidden !rounded-2xl bg-white dark:bg-stadium-900 border border-clay-line dark:border-stadium-700">
        <div className="flex items-center gap-2.5 px-3.5 py-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-semibold text-clay-muted dark:text-stadium-300 truncate">
                {over ? "Rest complete" : `Next: Set ${nextSetNumber}/${totalSets} · ${upcomingExerciseName}`}
              </p>
            </div>
            <p role="timer" aria-live="off" className="font-display text-3xl font-extrabold tabular-nums leading-none text-clay-ink dark:text-white">
              {timeFormatted}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Expand recovery view"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-clay-muted hover:bg-clay-lavender dark:hover:bg-stadium-800"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </button>
          {!over && (
            <button
              type="button"
              onClick={onAdd15}
              aria-label="Add 15 seconds"
              className="min-h-[2.75rem] rounded-xl bg-clay-lavender dark:bg-stadium-800 px-3 text-sm font-bold text-clay-ink dark:text-white"
            >
              +15 s
            </button>
          )}
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[2.75rem] rounded-xl px-3 text-sm font-bold text-ember-700 dark:text-ember-400 underline underline-offset-4"
          >
            {over ? "Dismiss" : "Skip rest"}
          </button>
        </div>
        <div aria-hidden="true" className="h-1.5 bg-clay-line dark:bg-stadium-800">
          <div className="h-full bg-mint-500 transition-[width] duration-200" style={{ width: `${100 - progressPercent}%` }} />
        </div>
        <p role="status" className="sr-only">
          {over ? "Rest is over. Ready for the next set." : ""}
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Rest timer"
      className="clay bg-gradient-to-b from-white via-clay-canvas to-clay-lavender/50 dark:from-stadium-900 dark:via-stadium-800 dark:to-stadium-950 p-5 sm:p-6 rounded-[1.75rem] border border-clay-line dark:border-stadium-700 shadow-lg text-center space-y-4"
    >
      {/* Top Tag & Controls */}
      <div className="flex items-center justify-between text-xs font-semibold text-clay-muted dark:text-stadium-300">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-clay-canvas dark:bg-stadium-800 px-3 py-1 border border-clay-line dark:border-stadium-700">
          <Sparkles className="h-3 w-3 text-ember-600" aria-hidden="true" />
          {over ? "Recovery Complete" : "Rest & Recovery"}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setAudioEnabled(!audioEnabled)}
            className="flex items-center gap-1 p-1.5 text-clay-muted dark:text-stadium-300 hover:text-clay-ink rounded-lg"
            aria-label={audioEnabled ? "Mute chime" : "Enable gentle chime on rest end"}
          >
            {audioEnabled ? <Volume2 className="h-4 w-4 text-ember-600" /> : <VolumeX className="h-4 w-4" />}
          </button>
          {compact && (
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Minimize recovery view"
              className="p-1.5 text-clay-muted dark:text-stadium-300 hover:text-clay-ink rounded-lg"
            >
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Large Calm Countdown Timer with Circular Progress */}
      <div className="relative flex items-center justify-center my-2">
        <svg className="w-40 h-40 transform -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
          <circle
            cx="50"
            cy="50"
            r="44"
            className="stroke-clay-line/80 dark:stroke-stadium-700 fill-none"
            strokeWidth="5"
          />
          <circle
            cx="50"
            cy="50"
            r="44"
            className="stroke-ember-500 fill-none transition-all duration-300 ease-linear"
            strokeWidth="5"
            strokeDasharray={276.46}
            strokeDashoffset={276.46 * (1 - progressPercent / 100)}
            strokeLinecap="round"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span role="timer" aria-live="off" className="font-display text-5xl font-extrabold text-clay-ink dark:text-white tracking-tight tabular-nums">
            {timeFormatted}
          </span>
          <span className="text-[0.68rem] font-bold uppercase tracking-wider text-clay-muted dark:text-stadium-400 mt-0.5">
            {paused ? "Paused" : over ? "Ready" : "Remaining"}
          </span>
        </div>
      </div>

      {/* Subtle Breathing Guidance */}
      <div className="flex items-center justify-center gap-2 text-xs font-medium text-clay-muted dark:text-stadium-300">
        <Wind className="h-4 w-4 text-lilac-700 dark:text-lilac-300" aria-hidden="true" />
        <span>Controlled nasal breathing • Lower heart rate</span>
      </div>

      {/* Upcoming Set Preview Card */}
      <div className="rounded-2xl bg-white/90 dark:bg-stadium-800/90 p-3.5 border border-clay-line/80 dark:border-stadium-700 text-left space-y-1">
        <p className="text-[0.68rem] font-bold uppercase tracking-wider text-ember-700 dark:text-ember-400">Next Up</p>
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-clay-ink dark:text-white truncate">
            {upcomingExerciseName}
          </h4>
          <span className="rounded-md bg-clay-peach dark:bg-ember-950/60 px-2 py-0.5 text-xs font-bold text-ember-800 dark:text-ember-300 shrink-0">
            Set {nextSetNumber} of {totalSets}
          </span>
        </div>
        {(targetReps !== undefined || targetWeight !== undefined) && (
          <p className="text-xs text-clay-muted dark:text-stadium-300">
            Target: {targetReps ? `${targetReps} reps` : ""}
            {targetWeight ? ` @ ${targetWeight} kg` : ""}
          </p>
        )}
      </div>

      {/* Actions: +15s and Skip */}
      <div className="flex items-center gap-3 pt-1">
        {!over && (
          <Button3D
            variant="white"
            onClick={onAdd15}
            className="flex-1 font-bold"
            aria-label="Add 15 seconds"
          >
            <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
            +15 s
          </Button3D>
        )}

        <Button3D
          variant="ember"
          onClick={onSkip}
          className="flex-1 font-bold"
        >
          <SkipForward className="h-4 w-4 mr-1" aria-hidden="true" />
          {over ? "Dismiss" : "Skip rest"}
        </Button3D>
      </div>
      <p role="status" className="sr-only">
        {over ? "Rest is over. Ready for the next set." : ""}
      </p>
    </section>
  );
}
