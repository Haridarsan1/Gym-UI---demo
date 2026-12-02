import { Link } from "react-router-dom";
import { QrCode } from "lucide-react";
import { useToday } from "@/api/hooks";
import type { TodayData } from "@/api/member";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard, SkeletonRows } from "@/design/Skeleton";
import { MEDIA, useMediaQuery } from "@/design/useMediaQuery";
import { greeting, formatWeekdayDate } from "@/lib/when";
import { MembershipCard } from "@/features/member/today/MembershipCard";
import { Notices } from "@/features/member/today/Notices";
import { ReviewCard } from "@/features/member/today/ReviewCard";
import { SessionsCard } from "@/features/member/today/SessionsCard";
import { WeekCard } from "@/features/member/today/WeekCard";
import { WorkoutCard } from "@/features/member/today/WorkoutCard";

/** Today (T07): what to do now, how the week is going, what is coming up, and anything that needs attention. */
export default function Today() {
  const query = useToday();
  return (
    <div>
      <QueryBoundary query={query} errorTitle="We couldn’t load today" skeleton={<TodaySkeleton />}>
        {(t) => <TodayContent t={t} />}
      </QueryBoundary>
    </div>
  );
}

function TodayContent({ t }: { t: TodayData }) {
  const desktop = useMediaQuery(MEDIA.desktop);
  const head = (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-w-subtle">{formatWeekdayDate(t.today)}</p>
        <h1 className="text-[1.8rem] font-bold leading-tight tracking-tight text-w-ink lg:text-[2.2rem]">
          {greeting(t.nowIso)}, {t.firstName}
        </h1>
      </div>
      <Link
        to="/m/pass"
        className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-full border border-w-border bg-w-surface px-4 text-sm font-semibold text-w-ink shadow-sm transition-colors hover:border-w-border-strong hover:bg-w-surface-alt"
      >
        <QrCode className="h-4 w-4 text-w-accent-fg" aria-hidden="true" />
        Check-in pass
      </Link>
    </header>
  );

  if (desktop) {
    return (
      <div className="space-y-6">
        {head}
        <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] items-start gap-7">
          <div className="space-y-6">
            <Notices t={t} />
            <WorkoutCard t={t} />
            <WeekCard t={t} part="strip" />
            <ReviewCard t={t} />
          </div>
          <div className="space-y-5">
            <WeekCard t={t} part="streak" />
            <SessionsCard t={t} />
            <MembershipCard t={t} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {head}
      <Notices t={t} />
      <WorkoutCard t={t} />
      <ReviewCard t={t} />
      <WeekCard t={t} />
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <SessionsCard t={t} />
        <MembershipCard t={t} />
      </div>
    </div>
  );
}

function TodaySkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading today" role="status">
      <h1 className="sr-only">Today</h1>
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonRows rows={2} />
    </div>
  );
}
