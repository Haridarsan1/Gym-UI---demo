import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronDown, ChevronUp, Wind, AlertTriangle, ShieldCheck, Play } from "lucide-react";
import { ExerciseViewer, type CameraViewAngle, type PlaybackSpeed } from "./ExerciseViewer";
import { AnatomyVisualization } from "./AnatomyVisualization";
import { getExerciseMetadata, mapMuscleToRigKey } from "./exerciseLibrary";
import { Button3D } from "@/design/Button3D";
import { WorkoutThemeProvider } from "./WorkoutTheme";

export default function ExerciseLearn() {
  return (
    <WorkoutThemeProvider>
      <ExerciseLearnInner />
    </WorkoutThemeProvider>
  );
}

function ExerciseLearnInner() {
  const { date, exerciseId = "ex_bench_press" } = useParams<{ date?: string; exerciseId: string }>();
  const navigate = useNavigate();

  const meta = getExerciseMetadata(exerciseId);

  const [angle, setAngle] = useState<CameraViewAngle>("three_quarter");
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [selectedAnatomyMuscle, setSelectedAnatomyMuscle] = useState<string | null>(null);
  const [mistakesOpen, setMistakesOpen] = useState(true);

  const rigHighlight = selectedAnatomyMuscle ? mapMuscleToRigKey(selectedAnatomyMuscle) : null;

  const backUrl = date ? `/m/workout/${date}/overview` : "/m/workouts";
  const startExerciseUrl = date ? `/m/workout/${date}` : "/m/workouts";

  return (
    <div className="space-y-5 max-w-4xl mx-auto pb-16 p-1 sm:p-2">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to={backUrl}
          className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-w-muted transition-colors hover:bg-w-surface-alt hover:text-w-ink"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Back to Overview
        </Link>
        <span className="rounded-full bg-w-accent-soft px-3 py-1 text-xs font-bold capitalize text-w-accent-fg">
          {meta.difficulty} Level
        </span>
      </div>

      {/* Main Container: Mobile 55-65% 3D Viewer, Desktop Side-by-Side */}
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6 items-start">
        <div className="space-y-4">
          <div className="w-full h-[55vh] min-h-[380px] max-h-[580px] sm:h-[480px]">
            <ExerciseViewer
              exerciseId={meta.id}
              animationKey={meta.animationKey}
              cameraAngle={angle}
              speed={speed}
              isPlaying={isPlaying}
              isLearningMode={true}
              highlightMuscle={rigHighlight}
              onAngleChange={setAngle}
              onSpeedChange={setSpeed}
              onPlayToggle={setIsPlaying}
              className="h-full w-full"
            />
          </div>

          <AnatomyVisualization
            primaryMuscles={meta.primaryMuscles}
            secondaryMuscles={meta.secondaryMuscles}
            selectedMuscle={selectedAnatomyMuscle}
            onSelectMuscle={(m) => setSelectedAnatomyMuscle((prev) => (prev === m ? null : m))}
          />
        </div>

        <div className="space-y-5">
          <div className="clay dark:bg-stadium-900 p-6 rounded-[2rem] border border-transparent dark:border-stadium-700 space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-ember-700 dark:text-ember-400">
                Instructional Demonstration
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-clay-ink dark:text-white">
                {meta.name}
              </h1>
              <p className="mt-1 text-xs text-clay-muted dark:text-stadium-400">
                Equipment: {meta.equipment.join(", ") || "Bodyweight"} • Category: {meta.category}
              </p>
            </div>

            <div className="rounded-2xl bg-clay-canvas dark:bg-stadium-800 p-3.5 space-y-1.5 border border-clay-line/70 dark:border-stadium-700 text-xs">
              <p className="font-bold text-clay-ink dark:text-white">Kinematic Posture Guide</p>
              <div className="space-y-1 text-clay-muted dark:text-stadium-300">
                <p>
                  <span className="font-semibold text-clay-ink dark:text-white">Setup:</span> {meta.startingPosture}
                </p>
                <p>
                  <span className="font-semibold text-clay-ink dark:text-white">Lockout / Peak:</span> {meta.endingPosture}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-clay-ink dark:text-white">Step-by-Step Technique:</h3>
              <ol className="space-y-2 text-xs sm:text-sm text-clay-ink dark:text-clay-canvas leading-relaxed">
                {meta.instructions.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ember-100 dark:bg-ember-950/60 text-[0.7rem] font-bold text-ember-800 dark:text-ember-300">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl bg-clay-peach/80 dark:bg-stadium-800 p-3.5 border border-ember-200/60 dark:border-stadium-700 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-ember-800 dark:text-ember-300">
                <Wind className="h-4 w-4" />
                <span>Trainer-Approved Breathing</span>
              </div>
              <p className="text-clay-ink dark:text-clay-canvas leading-relaxed">
                <strong className="text-ember-900 dark:text-ember-300">Inhale:</strong> {meta.breathing.inhale}
              </p>
              <p className="text-clay-ink dark:text-clay-canvas leading-relaxed">
                <strong className="text-ember-900 dark:text-ember-300">Exhale:</strong> {meta.breathing.exhale}
              </p>
              {meta.breathing.tip && (
                <p className="text-clay-muted dark:text-stadium-400 italic pt-1">{meta.breathing.tip}</p>
              )}
            </div>

            <div className="rounded-2xl bg-clay-canvas dark:bg-stadium-800 border border-clay-line dark:border-stadium-700 overflow-hidden">
              <button
                type="button"
                onClick={() => setMistakesOpen(!mistakesOpen)}
                className="w-full flex items-center justify-between p-3.5 text-xs font-bold text-clay-ink dark:text-white hover:bg-clay-lavender/40 dark:hover:bg-stadium-700/50 transition-colors"
              >
                <div className="flex items-center gap-1.5 text-status-danger-fg dark:text-red-400">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Common Biomechanical Mistakes ({meta.commonMistakes.length})</span>
                </div>
                {mistakesOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>

              {mistakesOpen && (
                <div className="px-3.5 pb-3.5 space-y-2.5 pt-1 text-xs border-t border-clay-line/50 dark:border-stadium-700">
                  {meta.commonMistakes.map((cm, idx) => (
                    <div key={idx} className="space-y-0.5">
                      <p className="font-bold text-red-700 dark:text-red-400">✕ {cm.mistake}</p>
                      <p className="text-clay-muted dark:text-stadium-300 pl-3">✓ Fix: {cm.fix}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {meta.trainerSafetyNotes.length > 0 && (
              <div className="rounded-2xl bg-clay-lavender/60 dark:bg-stadium-800 p-3 border border-lilac-200/60 dark:border-stadium-700 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-lilac-700 dark:text-lilac-300">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Trainer Safety Note</span>
                </div>
                {meta.trainerSafetyNotes.map((note, idx) => (
                  <p key={idx} className="text-clay-ink dark:text-clay-canvas">
                    {note}
                  </p>
                ))}
              </div>
            )}

            <div className="pt-2">
              <Button3D
                onClick={() => navigate(startExerciseUrl)}
                size="lg"
                haptic
                className="w-full font-bold"
              >
                <Play className="h-5 w-5 mr-1" />
                Start Exercise
              </Button3D>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
