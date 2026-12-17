import { CalendarClock, Receipt, Snowflake } from "lucide-react";
import type { TodayData } from "@/api/member";
import { Button3DLink } from "@/design/Button3D";
import { endingSoonBanner } from "@/domain/homeHero";
import { formatDate, formatDayMonth, formatRupees } from "@/lib/when";

/** Things that need attention before anything else, each with the action to take. Calm: money and access are never shown in red. */
export function Notices({ t }: { t: TodayData }) {
  const m = t.membership;
  const banner = endingSoonBanner({ membershipStatus: m?.status ?? null, daysLeft: m?.renewedFrom ? undefined : m?.daysLeft });
  const ending = banner && !t.dues;
  const dueInHero = !!t.dues?.overdue && m?.status === "active";
  return (
    <div className="space-y-3 empty:hidden">
      {t.dues && !dueInHero && (
        <aside aria-label="Payment due" className="rounded-2xl border border-w-champagne/40 bg-w-champagne-soft px-4 py-4 text-w-champagne-fg">
          <div className="flex items-start gap-3">
            <Receipt className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-[0.95rem]">
              {t.dues.overdue
                ? `Invoice ${t.dues.invoiceNumber} of ${formatRupees(t.dues.invoiceDuePaise)} was due ${t.dues.overdueDays} ${t.dues.overdueDays === 1 ? "day" : "days"} ago.`
                : `You have ${formatRupees(t.dues.invoiceDuePaise)} to pay on invoice ${t.dues.invoiceNumber}.`}
            </p>
          </div>
          <Button3DLink to={`/m/membership?pay=${t.dues.invoiceId}`} className="mt-3 w-full">
            Pay {formatRupees(t.dues.invoiceDuePaise)}
          </Button3DLink>
        </aside>
      )}
      {banner && t.dues && m && !dueInHero && (
        <p className="px-1 text-[0.95rem] text-w-muted">Your membership ends on {formatDayMonth(m.endsOn!)}. You can renew once this is paid.</p>
      )}
      {ending && m && (
        <aside aria-label="Membership ending soon" className="flex items-center gap-3 rounded-2xl border border-w-champagne/40 bg-w-champagne-soft px-4 py-2.5 text-w-champagne-fg">
          <CalendarClock className="h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-[0.95rem]">Ends in {m.daysLeft} days, on {formatDate(m.endsOn!)}.</p>
          <Button3DLink to="/m/membership?renew=1">
            Renew
          </Button3DLink>
        </aside>
      )}
      {m?.status === "frozen" && (
        <aside aria-label="Membership frozen" className="flex items-start gap-3 rounded-2xl border border-w-lavender/40 bg-w-lavender-soft px-4 py-3 text-w-lavender-fg">
          <Snowflake className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="text-[0.95rem]">
            Your membership is frozen{m.frozenUntil ? ` until ${formatDate(m.frozenUntil)}` : ""}. Your streak is paused and nothing counts as missed.
          </p>
        </aside>
      )}
    </div>
  );
}
