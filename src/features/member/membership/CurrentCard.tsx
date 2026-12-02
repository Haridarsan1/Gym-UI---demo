import { Snowflake } from "lucide-react";
import type { MembershipData } from "@/api";
import { MembershipStatusPill } from "@/design/StatusPills";
import { formatDate, formatRupees } from "@/lib/when";

function daysText(days: number): string {
  if (days === 0) return "ends today";
  if (days === 1) return "1 day left";
  if (days > 1) return `${days} days left`;
  return `ended ${-days} ${days === -1 ? "day" : "days"} ago`;
}

/** The plan, its status and validity, visits left on a visit pass, freeze details, and what was agreed when it was sold (M01, M02). */
export function CurrentCard({ d }: { d: MembershipData }) {
  const m = d.current!;
  const ended = m.status === "expired" || m.status === "canceled";
  const visits = m.visitsRemaining !== null ? m.visitsRemaining : null;
  return (
    <section aria-labelledby="plan-title" className="w-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-w-muted">Your plan</p>
          <h2 id="plan-title" className="mt-0.5 text-xl font-bold leading-tight text-w-ink">{m.planName}</h2>
        </div>
        <MembershipStatusPill status={m.status} />
      </div>

      {m.endsOn && (
        <p className="mt-3 text-w-ink">
          <span className="font-semibold">{ended ? "Ended" : visits !== null ? "Use your visits by" : "Valid until"} {formatDate(m.endsOn)}</span>
          {m.daysLeft !== undefined && m.status !== "canceled" ? <span className="text-w-muted"> ({daysText(m.daysLeft)})</span> : null}
        </p>
      )}
      <p className="text-sm text-w-muted">Started {formatDate(m.startsOn)}</p>

      {visits !== null && (
        <div className="mt-4">
          <p>
            <span className="font-display text-5xl font-extrabold leading-none text-w-ink">{visits}</span>{" "}
            <span className="text-w-muted">{visits === 1 ? "visit left" : "visits left"}{m.visitsTotal ? ` of ${m.visitsTotal}` : ""}</span>
          </p>
          {m.visitsTotal ? (
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-w-surface-alt" role="img" aria-label={`${m.visitsTotal - visits} of ${m.visitsTotal} visits used`}>
              <div className="h-full rounded-full bg-w-accent" style={{ width: `${Math.round(((m.visitsTotal - visits) / m.visitsTotal) * 100)}%` }} />
            </div>
          ) : null}
        </div>
      )}

      {m.freeze && (m.freeze.current || m.status === "frozen") && (
        <div className="mt-4 flex items-start gap-3 rounded-xl bg-status-frozen-bg px-4 py-3 text-status-frozen-fg">
          <Snowflake className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="text-[0.95rem]">
            <p className="font-semibold">Frozen from {formatDate(m.freeze.from)}{m.freeze.to ? ` until ${formatDate(m.freeze.to)}` : ""}</p>
            <p>Reason: {m.freeze.reason}. Your streak is paused and nothing counts as missed.</p>
          </div>
        </div>
      )}
      {m.canceledEffectiveOn && <p className="mt-3 text-[0.95rem] text-w-muted">Canceled, effective {formatDate(m.canceledEffectiveOn)}.</p>}
      {m.graceUntil && m.graceUntil >= d.today && <p className="mt-3 text-[0.95rem] text-w-muted">You can still train until {formatDate(m.graceUntil)} while you renew.</p>}

      {d.next && (
        <p className="mt-4 rounded-xl bg-status-active-bg px-4 py-3 text-[0.95rem] text-status-active-fg">
          Renewed: {d.next.planName} starts {formatDate(d.next.startsOn)}{d.next.endsOn ? ` and runs until ${formatDate(d.next.endsOn)}` : ""}.
        </p>
      )}

      <h3 className="mt-5 font-bold text-w-ink">What your plan includes</h3>
      <ul className="mt-2 space-y-1.5 text-[0.95rem] text-w-ink" aria-label="What your plan includes">
        {m.includes.map((line) => (
          <li key={line} className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-w-accent" aria-hidden="true" />
            <span>{line}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 rounded-xl bg-w-surface-alt px-3.5 py-2.5 text-sm text-w-muted">Agreed when you joined: {formatRupees(m.agreedPricePaise)} plus 18% GST. Later price changes don’t affect this membership.</p>
    </section>
  );
}
