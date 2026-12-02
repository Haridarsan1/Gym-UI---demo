import { Link } from "react-router-dom";
import { Dumbbell } from "lucide-react";
import type { TodayData } from "@/api/member";
import { Button3DLink } from "@/design/Button3D";
import { freeCancellationText, whenText } from "@/lib/when";

/** Personal-training credits and the next booking, with the exact time free cancellation ends. */
export function SessionsCard({ t }: { t: TodayData }) {
  const { credits, nextBooking: b } = t;
  if (!b && credits.available + credits.reserved + credits.consumed === 0) return null;
  return (
    <section aria-labelledby="sessions-title" className="w-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 id="sessions-title" className="text-base font-bold tracking-tight text-w-ink">Training sessions</h2>
        {credits.reserved > 0 && <span className="text-xs font-medium text-w-subtle">{credits.reserved} held for a booking</span>}
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="font-display text-5xl font-extrabold leading-none text-w-ink tabular">{credits.available}</span>
        {" "}
        <span className="text-sm text-w-muted">{credits.available === 1 ? "session left" : "sessions left"}</span>
      </div>
      {b ? (
        <div className="mt-4 rounded-xl border border-w-border border-l-2 border-l-w-accent bg-w-surface-alt p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-w-ink">
            <Dumbbell className="h-4 w-4 shrink-0 text-w-accent-fg" aria-hidden="true" />
            {whenText(b.startsAt, t.nowIso)} with {b.trainerName}
          </p>
          <p className="mt-0.5 text-sm text-w-muted">{b.branchName}</p>
          <p className="mt-1 text-xs text-w-muted">{freeCancellationText(b.freeUntil, t.nowIso, b.lateConsumesCredit)}</p>
          <Link to="/m/bookings" className="mt-2 inline-flex min-h-[2.75rem] items-center text-sm font-semibold text-w-ink underline underline-offset-4">
            Manage bookings
          </Link>
        </div>
      ) : (
        credits.available > 0 && (
          <Button3DLink to="/m/bookings" variant="lilac" className="mt-4 w-full">
            Book a session
          </Button3DLink>
        )
      )}
    </section>
  );
}
