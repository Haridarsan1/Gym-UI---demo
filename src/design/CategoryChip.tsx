import { Activity, Dumbbell, PersonStanding, Users, type LucideIcon } from "lucide-react";
import { GROUP_WORDS, exerciseGroup, type ExerciseGroup } from "@/domain/exerciseGroups";
import { cn } from "@/lib/format";

/** One colour and icon for each kind of exercise, the same wherever a category is shown. */
export const GROUP_STYLE: Record<ExerciseGroup, { chip: string; Icon: LucideIcon }> = {
  strength: { chip: "bg-w-champagne-soft text-w-champagne-fg", Icon: Dumbbell },
  cardio: { chip: "bg-w-sage-soft text-w-sage-fg", Icon: Activity },
  mobility: { chip: "bg-w-lavender-soft text-w-lavender-fg", Icon: PersonStanding },
  class: { chip: "bg-w-ember-soft text-w-ember", Icon: Users },
};

export function CategoryChip({ category, className }: { category: string; className?: string }) {
  const g = exerciseGroup(category);
  const { chip, Icon } = GROUP_STYLE[g];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold", chip, className)}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      {GROUP_WORDS[g]}
    </span>
  );
}
