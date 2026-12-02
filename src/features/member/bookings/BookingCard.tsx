import type { BookingPolicy, BookingView } from "@/api";
import { Button3D } from "@/design/Button3D";
import { istDateOf } from "@/domain/dates";
import { TrainerAvatar } from "@/features/member/components/TrainerAvatar";
import { formatTime, formatWeekdayDate, freeCancellationText, lateTermsText } from "@/lib/when";

/** Status in words. Attended is filled sage; booked is lavender; cancelled/no-show are neutral. */
const PILL: Record<string, { label: string; className: string }> = {
  booked: { label: "Booked", className: "border border-w-lavender bg-w-lavender-soft text-w-ink" },
  attended: { label: "Attended", className: "bg-w-sage-soft text-w-sage-fg" },
  canceled: { label: "Cancelled", className: "border border-w-border bg-w-surface-alt text-w-muted" },
  no_show: { label: "No-show", className: "border border-w-border bg-w-surface-alt text-w-muted" },
  awaiting: { label: "Time passed", className: "border border-w-border bg-w-surface-alt text-w-muted" },
};

function Pill({ kind }: { kind: keyof typeof PILL }) {
  const p = PILL[kind]!;
  return <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${p.className}`}>{p.label}</span>;
}

const when = (b: BookingView) => `${formatTime(b.startsAt)} to ${formatTime(b.endsAt)}`;
const coach = (name: string) => `Coach ${name.split(" ")[0]}`;

/** An upcoming session: when, who, the exact free-cancellation time and the late terms, and what can be done with it. */
export function UpcomingCard({ b, policy, nowIso, onReschedule, onCancel }: { b: BookingView; policy: BookingPolicy; nowIso: string; onReschedule: () => void; onCancel: () => void }) {
  return (
    <article aria-label={`${formatWeekdayDate(istDateOf(b.startsAt))}, ${formatTime(b.startsAt)} with ${coach(b.trainerName)}`} className="w-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold leading-tight text-w-ink">{formatWeekdayDate(istDateOf(b.startsAt))}, {formatTime(b.startsAt)}</h3>
          <p className="mt-0.5 text-sm text-w-muted">{when(b)}</p>
        </div>
        <Pill kind="booked" />
      </div>
      <div className="mt-3.5 flex items-center gap-3 text-sm">
        <TrainerAvatar name={b.trainerName} size="sm" />
        <div>
          <p className="font-semibold text-w-ink">{coach(b.trainerName)}</p>
          <p className="text-xs text-w-muted">{b.branchName}</p>
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-w-border bg-w-surface-alt px-3.5 py-2.5">
        <p className="text-[0.9rem] font-semibold text-w-ink">{freeCancellationText(b.freeUntil, nowIso, policy.lateCancelConsumesCredit)}</p>
        <p className="mt-0.5 text-xs text-w-muted">{lateTermsText(b.freeUntil, nowIso, policy.lateCancelConsumesCredit, policy.noShowConsumesCredit)}</p>
      </div>
      {b.canCancel ? (
        <div className="mt-4 flex gap-3">
          {b.canReschedule ? (
            <Button3D variant="white" className="flex-1" onClick={onReschedule}>
              Reschedule
            </Button3D>
          ) : null}
          <Button3D variant="white" className="flex-1" aria-label="Cancel session" onClick={onCancel}>
            Cancel
          </Button3D>
        </div>
      ) : (
        <p className="mt-3 text-sm text-w-muted">This session has started, so it can’t be changed.</p>
      )}
      {b.canCancel && !b.canReschedule && <p className="mt-2.5 text-xs text-w-muted">Moving a session was free until {formatTime(b.freeUntil)} {formatWeekdayDate(istDateOf(b.freeUntil))}. You can still cancel it under the late terms.</p>}
    </article>
  );
}

/** A finished booking and how it ended, in plain neutral words. */
export function PastCard({ b }: { b: BookingView }) {
  const kind = b.awaitingMark ? "awaiting" : b.status;
  const note =
    b.status === "attended" ? "You trained. The session credit was used."
    : b.status === "no_show" ? "You did not turn up this time. The session credit was used."
    : b.status === "canceled" ? (b.credit === "used" ? "Cancelled after the free-cancellation time. The session credit was used." : "Cancelled in time. The session credit went back to your balance.")
    : b.awaitingMark ? "The session time has passed. Your trainer will mark it attended." : "";
  return (
    <article aria-label={`${formatWeekdayDate(istDateOf(b.startsAt))}, ${formatTime(b.startsAt)} with ${coach(b.trainerName)}, ${PILL[kind]!.label}`} className="w-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <TrainerAvatar name={b.trainerName} size="sm" />
          <div>
            <h3 className="font-bold text-w-ink">{formatWeekdayDate(istDateOf(b.startsAt))}, {formatTime(b.startsAt)}</h3>
            <p className="mt-0.5 text-sm text-w-muted">{coach(b.trainerName)}, {b.branchName}</p>
          </div>
        </div>
        <Pill kind={kind} />
      </div>
      {note && <p className="mt-2.5 text-sm text-w-muted">{note}</p>}
    </article>
  );
}
