import { useState } from "react";
import { Sparkles, Info } from "lucide-react";

interface AnatomyProps {
  primaryMuscles: string[];
  secondaryMuscles: string[];
  selectedMuscle?: string | null;
  onSelectMuscle?: (muscle: string) => void;
  className?: string;
}

export function AnatomyVisualization({
  primaryMuscles,
  secondaryMuscles,
  selectedMuscle,
  onSelectMuscle,
  className = "",
}: AnatomyProps) {
  const [active, setActive] = useState<string | null>(selectedMuscle ?? null);

  const handleClick = (m: string) => {
    const next = active === m ? null : m;
    setActive(next);
    onSelectMuscle?.(m);
  };

  return (
    <div className={`clay-flat p-4 space-y-3 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-ember-600" aria-hidden="true" />
          <h4 className="text-sm font-bold tracking-tight">Target Muscle Groups</h4>
        </div>
        <span className="text-xs text-clay-muted">Educational Anatomy</span>
      </div>

      {/* Visual anatomical muscle group tags */}
      <div className="space-y-2">
        <div>
          <p className="text-xs font-semibold text-clay-muted mb-1.5">Primary Movers</p>
          <div className="flex flex-wrap gap-1.5">
            {primaryMuscles.map((muscle) => {
              const selected = active === muscle;
              return (
                <button
                  key={muscle}
                  type="button"
                  onClick={() => handleClick(muscle)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all ${
                    selected
                      ? "bg-ember-600 text-white shadow-xs"
                      : "bg-ember-100 text-ember-800 dark:bg-ember-950/60 dark:text-ember-300 hover:bg-ember-200"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-ember-500 animate-pulse" />
                  {muscle}
                </button>
              );
            })}
          </div>
        </div>

        {secondaryMuscles.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-clay-muted mb-1.5">Secondary & Stabilizers</p>
            <div className="flex flex-wrap gap-1.5">
              {secondaryMuscles.map((muscle) => {
                const selected = active === muscle;
                return (
                  <button
                    key={muscle}
                    type="button"
                    onClick={() => handleClick(muscle)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      selected
                        ? "bg-lilac-700 text-white shadow-xs"
                        : "bg-clay-lavender text-lilac-700 dark:bg-stadium-800 dark:text-lilac-300 hover:bg-lilac-100"
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-lilac-500" />
                    {muscle}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Explanatory note */}
      <div className="rounded-xl bg-clay-peach/70 dark:bg-stadium-900/60 p-2.5 flex items-start gap-2 text-xs text-clay-muted">
        <Info className="h-3.5 w-3.5 shrink-0 text-ember-600 mt-0.5" />
        <p>
          Primary movers produce the main force for the lift. Secondary muscles stabilize adjacent joints and maintain optimal biomechanical alignment.
        </p>
      </div>
    </div>
  );
}
