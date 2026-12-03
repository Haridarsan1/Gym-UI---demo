import { CalendarClock, MapPin, Receipt } from "lucide-react";
import type { TodayData } from "@/api/member";
import { Button3DLink } from "@/design/Button3D";
import { homeHero, type HeroFacts } from "@/domain/homeHero";
import { formatDate, formatRupees, whenText } from "@/lib/when";
import { WorkoutCard } from "@/features/member/today/WorkoutCard";

export function heroFacts(t: TodayData): HeroFacts {
  return {
    membershipStatus: t.membership?.status ?? null,
    plan: t.plan.state === "workout" ? { state: "workout", logStatus: t.plan.logStatus } : { state: t.plan.state },
    daysLeft: t.membership?.renewedFrom ? undefined : t.membership?.daysLeft,
    overdue: t.dues?.overdue,
    nextBooking: t.nextBooking,
    nowIso: t.nowIso,
  };
}

/** The one card that leads Home. The rule for which one is in domain/homeHero.ts. */
export function Hero({ t }: { t: TodayData }) {
  const b = t.nextBooking;
  const kind = homeHero(heroFacts(t));
  const m = t.membership;
  if (kind === "membership" && m?.status === "active") {
    const overdue = !!t.dues?.overdue;
    const Icon = overdue ? Receipt : CalendarClock;
    const title = overdue ? "An invoice is overdue" : m.daysLeft === 0 ? "Your membership ends today" : `Your membership ends in ${m.daysLeft} ${m.daysLeft === 1 ? "day" : "days"}`;
    const text = overdue && t.dues ? `${formatRupees(t.dues.invoiceDuePaise)} on invoice ${t.dues.invoiceNumber}, due ${t.dues.overdueDays} ${t.dues.overdueDays === 1 ? "day" : "days"} ago.` : `It ends on ${formatDate(m.endsOn!)}.`;
    return (
      <aside aria-label={overdue ? "Payment due" : "Membership ending soon"} className="rounded-[1.5rem] border border-w-champagne/40 bg-w-champagne-soft p-6 text-w-champagne-fg sm:p-7">
        <Icon className="h-7 w-7" aria-hidden="true" />
        <h2 id="hero-title" className="mt-3 text-xl font-bold text-w-ink">{title}</h2>
        <p className="mt-1">{text}</p>
        <Button3DLink to={overdue && t.dues ? `/m/membership?pay=${t.dues.invoiceId}` : "/m/membership?renew=1"} size="lg" className="mt-5 w-full">
          {overdue && t.dues ? `Pay ${formatRupees(t.dues.invoiceDuePaise)}` : "Renew"}
        </Button3DLink>
      </aside>
    );
  }
  if (b && kind === "booking_soon") {
    const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${t.gymName} ${b.branchName}`)}`;
    return (
      <section aria-labelledby="hero-title" className="rounded-[1.5rem] border border-[#2C2825] bg-[#1B1917] p-6 text-[#F5F0E6] shadow-[0_14px_34px_-18px_rgba(20,20,20,0.55)] dark:border-w-border-strong sm:p-7">
        <span className="inline-flex rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 text-xs font-semibold text-[#F29561]">Personal training</span>
        <h2 id="hero-title" className="mt-3 text-2xl font-bold tracking-tight text-white">{whenText(b.startsAt, t.nowIso)}</h2>
        <p className="mt-1 text-[#B4ABA0]">With {b.trainerName}{b.branchName ? `, ${b.branchName}` : ""}</p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Button3DLink to="/m/pass" size="lg" className="flex-1">Open check-in pass</Button3DLink>
          <a
            href={maps}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[2.75rem] flex-1 items-center justify-center gap-2 rounded-full border border-white/15 px-4 font-semibold text-white transition-colors hover:bg-white/[0.08]"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            Get directions
          </a>
        </div>
      </section>
    );
  }
  return <WorkoutCard t={t} />;
}
