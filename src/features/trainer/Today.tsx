import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarCheck } from "lucide-react";
import { useTrainerToday } from "@/api/trainerHooks";
import type { TrainerTodayData } from "@/api/trainer";
import { Avatar } from "@/design/Avatar";
import { Button3DLink } from "@/design/Button3D";
import { QueryBoundary } from "@/design/QueryBoundary";
import { ThreeZone } from "@/design/layout/ThreeZone";
import { SkeletonCard, SkeletonRows } from "@/design/Skeleton";
import { useSplit, useWide } from "@/design/useMediaQuery";
import { cn } from "@/lib/format";
import { formatWeekdayDate, greeting } from "@/lib/when";
import { ClientRow } from "@/features/trainer/today/ClientRow";
import { categoriesFor, flagsFor, type Category, type CategoryKey } from "@/features/trainer/today/categories";

/**
 * Trainer Today (T07). Five lists of clients: today’s sessions, overdue reviews, missed workouts, expiring credits and clients
 * waiting for a plan.
 *
 * - Phone: one column, the lists one after another (the long ones show three clients and a “Show all”).
 * - From 768 px: the five lists as a menu on the left and the chosen one beside it (`?show=`).
 * - From 1280 px: a third zone with the selected client at a glance (`?client=`).
 */
export default function TrainerToday() {
  const query = useTrainerToday();
  return (
    <QueryBoundary query={query} errorTitle="We couldn’t load today" skeleton={<TodaySkeleton />}>
      {(t) => <TodayContent t={t} />}
    </QueryBoundary>
  );
}

function TodaySkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <SkeletonCard label="Loading today" />
      <SkeletonRows />
    </div>
  );
}

function summary(t: TrainerTodayData): string {
  const parts: string[] = [];
  const left = t.sessions.filter((s) => s.phase !== "done").length;
  if (t.sessions.length) parts.push(`${t.sessions.length} ${t.sessions.length === 1 ? "session" : "sessions"} today${left < t.sessions.length ? `, ${left} still to come` : ""}`);
  else parts.push("No sessions today");
  const need = new Set([...t.overdueReviews, ...t.missed, ...t.awaitingPlan].map((x) => x.memberId)).size;
  parts.push(need ? `${need} ${need === 1 ? "client needs" : "clients need"} you` : "nobody is waiting on you");
  return `${parts.join(". ")}.`;
}

function TodayContent({ t }: { t: TrainerTodayData }) {
  const split = useSplit();
  const wide = useWide();
  const [params, setParams] = useSearchParams();
  const categories = categoriesFor(t);
  const defaultKey: CategoryKey = categories.find((c) => c.rows.length > 0)?.key ?? "sessions";
  const asked = params.get("show");
  const current = categories.find((c) => c.key === asked) ?? categories.find((c) => c.key === defaultKey)!;

  const left = t.sessions.filter((s) => s.phase !== "done").length;
  const need = new Set([...t.overdueReviews, ...t.missed, ...t.awaitingPlan].map((x) => x.memberId)).size;

  const head = (
    <header className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wide text-clay-muted dark:text-stadium-400">{formatWeekdayDate(t.today)}</p>
          <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight lg:text-[2.125rem]">
            {greeting(t.nowIso)}, {t.firstName}
          </h1>
          <p className="text-sm text-clay-muted dark:text-stadium-300">{summary(t)}</p>
        </div>
        <nav aria-label="Quick actions" className="flex flex-wrap gap-2">
          <Link to="/t/clients" className="inline-flex min-h-[2.75rem] items-center rounded-xl border border-clay-line dark:border-stadium-700 bg-white dark:bg-stadium-900 px-3.5 text-sm font-semibold text-clay-ink dark:text-clay-canvas shadow-sm transition-colors hover:bg-clay-canvas dark:hover:bg-stadium-800">
            All clients
          </Link>
          <Link to="/t/schedule" className="inline-flex min-h-[2.75rem] items-center rounded-xl border border-clay-line dark:border-stadium-700 bg-white dark:bg-stadium-900 px-3.5 text-sm font-semibold text-clay-ink dark:text-clay-canvas shadow-sm transition-colors hover:bg-clay-canvas dark:hover:bg-stadium-800">
            Schedule
          </Link>
          <Link to="/t/library/programs" className="inline-flex min-h-[2.75rem] items-center rounded-xl border border-clay-line dark:border-stadium-700 bg-white dark:bg-stadium-900 px-3.5 text-sm font-semibold text-clay-ink dark:text-clay-canvas shadow-sm transition-colors hover:bg-clay-canvas dark:hover:bg-stadium-800">
            Programs
          </Link>
        </nav>
      </div>
      <dl aria-label="Coaching overview" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="app-kpi p-3.5 sm:p-4">
          <dt className="text-xs font-semibold tracking-wide text-clay-muted dark:text-stadium-400">Sessions today</dt>
          <dd className="mt-1 font-display text-3xl font-extrabold leading-none tabular sm:text-4xl">{t.sessions.length}</dd>
          <dd className="mt-1 text-xs text-clay-muted dark:text-stadium-300">{t.sessions.length === 0 ? "Open schedule" : left === 0 ? "All completed" : `${left} still to come`}</dd>
        </div>
        <div className="app-kpi p-3.5 sm:p-4">
          <dt className="text-xs font-semibold tracking-wide text-clay-muted dark:text-stadium-400">Need attention</dt>
          <dd className="mt-1 font-display text-3xl font-extrabold leading-none tabular sm:text-4xl">{need}</dd>
          <dd className="mt-1 text-xs text-clay-muted dark:text-stadium-300">{need === 0 ? "All caught up" : "Unique clients"}</dd>
        </div>
        <div className="app-kpi p-3.5 sm:p-4">
          <dt className="text-xs font-semibold tracking-wide text-clay-muted dark:text-stadium-400">Reviews overdue</dt>
          <dd className="mt-1 font-display text-3xl font-extrabold leading-none tabular sm:text-4xl">{t.overdueReviews.length}</dd>
          <dd className="mt-1 text-xs text-clay-muted dark:text-stadium-300">Client check-ins</dd>
        </div>
        <div className="app-kpi p-3.5 sm:p-4">
          <dt className="text-xs font-semibold tracking-wide text-clay-muted dark:text-stadium-400">Awaiting plan</dt>
          <dd className="mt-1 font-display text-3xl font-extrabold leading-none tabular sm:text-4xl">{t.awaitingPlan.length}</dd>
          <dd className="mt-1 text-xs text-clay-muted dark:text-stadium-300">Active without program</dd>
        </div>
      </dl>
    </header>
  );

  if (!split) {
    return (
      <div className="space-y-5">
        {head}
        {categories.map((c) => (
          <StackedSection key={c.key} category={c} />
        ))}
      </div>
    );
  }

  const select = (key: CategoryKey) => setParams((p) => (p.delete("client"), p.set("show", key), p), { replace: true });
  const pick = (memberId: string) => setParams((p) => (p.set("client", memberId), p), { replace: true });
  // The context panel follows the chosen client, or else the next session, or else the first client in the list.
  const nextSession = t.sessions.find((s) => s.phase === "next" || s.phase === "now") ?? t.sessions.find((s) => s.phase === "unmarked");
  const glanceId = params.get("client") ?? nextSession?.memberId ?? current.rows[0]?.memberId ?? categories.flatMap((c) => c.rows)[0]?.memberId;

  return (
    <div className="space-y-6">
      {head}
      <ThreeZone
        listWidth={wide ? "minmax(15rem,17rem)" : "minmax(11.5rem,13rem)"}
        list={<CategoryMenu categories={categories} current={current.key} onSelect={select} />}
        detail={<DetailList category={current} selectable={wide} side={wide} selectedId={glanceId} onPick={pick} />}
        context={<ClientGlance t={t} memberId={glanceId} />}
      />
    </div>
  );
}

/** Phone: a list’s title with its count, and the first three clients. */
function StackedSection({ category: c }: { category: Category }) {
  const [all, setAll] = useState(false);
  const shown = all ? c.rows : c.rows.slice(0, c.key === "sessions" ? 6 : 3);
  return (
    <section aria-labelledby={`sec-${c.key}`} className="app-surface p-4">
      <h2 id={`sec-${c.key}`} className="flex items-center gap-2 text-base font-bold tracking-tight">
        <c.icon className="h-4 w-4 text-clay-muted dark:text-stadium-400" aria-hidden="true" />
        {c.title}
        <span className="ml-auto rounded-full bg-clay-canvas dark:bg-stadium-800 px-2.5 py-0.5 text-xs font-semibold text-clay-muted dark:text-stadium-300 tabular">{c.rows.length}</span>
      </h2>
      {c.rows.length === 0 ? (
        <p className="mt-2 text-sm text-clay-muted dark:text-stadium-400">{c.empty.title}.</p>
      ) : (
        <ul className="mt-2 divide-y divide-clay-line/60 dark:divide-stadium-800/70">
          {shown.map((r) => (
            <li key={r.id} className="py-1 first:pt-0 last:pb-0">
              <ClientRow row={r} selectable={false} selected={false} onSelect={() => undefined} />
            </li>
          ))}
        </ul>
      )}
      {c.rows.length > shown.length && (
        <button type="button" onClick={() => setAll(true)} className="mt-2 min-h-[2.75rem] cursor-pointer px-2 text-sm font-semibold underline underline-offset-4">
          Show all {c.rows.length}
        </button>
      )}
    </section>
  );
}

/** Zone 1: the five lists and how many clients each holds. */
function CategoryMenu({ categories, current, onSelect }: { categories: Category[]; current: CategoryKey; onSelect: (k: CategoryKey) => void }) {
  return (
    <nav aria-label="Your day" className="app-surface p-2">
      <ul className="space-y-1">
        {categories.map((c) => (
          <li key={c.key}>
            <button
              type="button"
              onClick={() => onSelect(c.key)}
              aria-current={c.key === current ? "true" : undefined}
              className={cn(
                "flex min-h-[3.25rem] w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition-all",
                c.key === current
                  ? "border border-ember-300/70 bg-ember-50/75 text-clay-ink dark:border-ember-500/40 dark:bg-ember-800/25 dark:text-white [&>svg]:text-ember-600 dark:[&>svg]:text-ember-400"
                  : "border border-transparent hover:bg-clay-canvas/70 dark:hover:bg-stadium-800/60"
              )}
            >
              <c.icon className="h-4 w-4 shrink-0 text-clay-muted dark:text-stadium-400" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-tight">{c.title}</span>
                <span className="hidden text-xs text-clay-muted dark:text-stadium-400 xl:block">{c.hint}</span>
              </span>
              <span className="font-display text-2xl font-extrabold tabular" aria-label={`${c.rows.length} clients`}>
                {c.rows.length}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Zone 2: the clients in the chosen list. */
function DetailList({ category: c, selectable, side, selectedId, onPick }: { category: Category; selectable: boolean; side: boolean; selectedId?: string; onPick: (id: string) => void }) {
  return (
    <section aria-labelledby="detail-title" className="app-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 border-b border-clay-line/70 dark:border-stadium-800 pb-3">
        <h2 id="detail-title" className="flex items-center gap-2 text-base font-bold tracking-tight">
          <c.icon className="h-4 w-4 text-ember-600 dark:text-ember-400" aria-hidden="true" />
          {c.title}
        </h2>
        <span className="text-xs font-semibold text-clay-muted dark:text-stadium-400 tabular">{c.rows.length} {c.rows.length === 1 ? "item" : "items"}</span>
      </div>
      {c.rows.length === 0 ? (
        <div className="app-surface-muted mt-4 p-6 text-center">
          <CalendarCheck className="mx-auto h-7 w-7 text-clay-muted dark:text-stadium-400" aria-hidden="true" />
          <p className="mt-2 font-semibold">{c.empty.title}</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-clay-muted dark:text-stadium-300">{c.empty.body}</p>
        </div>
      ) : (
        <ul className="mt-2 divide-y divide-clay-line/60 dark:divide-stadium-800/70" aria-label={c.title}>
          {c.rows.map((r) => (
            <li key={r.id} className="py-1 first:pt-0 last:pb-0">
              <ClientRow row={r} selectable={selectable} selected={selectable && r.memberId === selectedId} onSelect={onPick} side={side} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Zone 3 (1280 px and up): one client at a glance, and why they are on today’s lists. */
function ClientGlance({ t, memberId }: { t: TrainerTodayData; memberId?: string }) {
  const name = memberId ? [...t.sessions, ...t.overdueReviews, ...t.missed, ...t.expiring, ...t.awaitingPlan].find((x) => x.memberId === memberId)?.name : undefined;
  if (!memberId || !name) {
    return (
      <aside aria-label="Client at a glance" className="app-surface p-5 text-sm text-clay-muted dark:text-stadium-400">
        Pick a client to see why they are on your list.
      </aside>
    );
  }
  const flags = flagsFor(t, memberId);
  return (
    <aside aria-label="Client at a glance" className="app-surface p-5">
      <div className="flex items-center gap-3">
        <Avatar name={name} className="h-12 w-12 text-base" />
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold tracking-tight">{name}</h2>
          <p className="text-xs font-medium text-clay-muted dark:text-stadium-400">{flags.length === 1 ? "On one list today" : `On ${flags.length} lists today`}</p>
        </div>
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {flags.map((f) => (
          <li key={f} className="app-surface-muted border-l-2 border-l-ember-600 px-3 py-2.5">
            {f}
          </li>
        ))}
      </ul>
      <Button3DLink to={`/t/clients/${memberId}`} size="lg" className="mt-5 w-full">
        Open {name.split(" ")[0]}
      </Button3DLink>
      <Link to="/t/clients" className="mt-2 inline-flex min-h-[2.75rem] items-center text-sm font-semibold underline underline-offset-4">
        All clients
      </Link>
    </aside>
  );
}
