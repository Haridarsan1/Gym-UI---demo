import { Link } from "react-router-dom";
import { cn } from "@/lib/format";

export type ProgressTab = "body" | "training" | "reviews";

const TABS: Array<{ id: ProgressTab; label: string; to: string }> = [
  { id: "body", label: "Body", to: "/m/progress?tab=body" },
  { id: "training", label: "Training", to: "/m/progress?tab=training" },
  { id: "reviews", label: "Reviews", to: "/m/progress/reviews" },
];

/** Body, Training and Reviews: the three parts of Progress. The first two are in the address as ?tab=, Reviews is its own page. */
export function ProgressTabs({ current }: { current: ProgressTab }) {
  return (
    <nav aria-label="Section" className="flex gap-1 rounded-full border border-w-border bg-w-surface-alt p-1">
      {TABS.map((t) => (
        <Link
          key={t.id}
          to={t.to}
          replace={t.id !== "reviews" && current !== "reviews"}
          aria-current={t.id === current ? "page" : undefined}
          className={cn("inline-flex min-h-[2.75rem] flex-1 items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors", t.id === current ? "bg-w-ink text-w-canvas shadow-sm" : "text-w-muted hover:text-w-ink")}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
