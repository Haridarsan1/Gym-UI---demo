import { Link } from "react-router-dom";
import { MessageSquareText } from "lucide-react";
import type { TodayData } from "@/api/member";
import { formatDayMonth } from "@/lib/when";
import { istDateOf } from "@/domain/dates";

/** A card that appears while there is a shared review you have not opened (T06). */
export function ReviewCard({ t }: { t: TodayData }) {
  const r = t.newReview;
  if (!r) return null;
  return (
    <section aria-labelledby="review-title" className="w-card p-5">
      <div className="flex items-start gap-3.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-w-lavender-soft text-w-lavender-fg">
          <MessageSquareText className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 id="review-title" className="font-bold text-w-ink">
              New review from Coach {r.trainerName.split(" ")[0]}
            </h2>
            <span className="text-xs text-w-subtle">{formatDayMonth(istDateOf(r.createdAt))}</span>
          </div>
          <p className="mt-1 text-sm text-w-muted">{r.excerpt}</p>
          <Link to="/m/progress/reviews" className="mt-2 inline-flex min-h-[2.75rem] items-center text-sm font-semibold text-w-ink underline underline-offset-4">
            Read review
          </Link>
        </div>
      </div>
    </section>
  );
}
