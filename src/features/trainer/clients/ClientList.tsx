import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { useClients } from "@/api/trainerHooks";
import type { ClientFlag, ClientRowData } from "@/api/clients";
import { Avatar } from "@/design/Avatar";
import { QueryBoundary } from "@/design/QueryBoundary";
import { EmptyState } from "@/design/States";
import { SkeletonRows } from "@/design/Skeleton";
import { cn } from "@/lib/format";
import { formatDayMonth } from "@/lib/when";
import { Chips } from "@/features/member/progress/MetricCard";

export const FLAG_TEXT: Record<ClientFlag, string> = { review: "Review overdue", missed: "Behind", plan: "Needs a plan", credits: "Credits expiring", frozen: "Frozen" };
const FLAG_TONE: Record<ClientFlag, string> = {
  review: "bg-status-pending-bg text-status-pending-fg",
  missed: "bg-status-danger-bg text-status-danger-fg",
  plan: "bg-lilac-100 text-lilac-700",
  credits: "bg-status-pending-bg text-status-pending-fg",
  frozen: "bg-status-frozen-bg text-status-frozen-fg",
};

type Filter = "all" | ClientFlag;
const FILTERS: Array<{ value: Filter; label: string }> = [{ value: "all", label: "Everyone" }, { value: "review", label: "Review overdue" }, { value: "missed", label: "Behind" }, { value: "plan", label: "Needs a plan" }, { value: "credits", label: "Credits expiring" }, { value: "frozen", label: "Frozen" }];

/** The trainer’s clients: a search box, a filter, and one row each with how well they are sticking to their plan. */
export function ClientList({ selectedId, search, filter, onSearch, onFilter, linkSuffix }: { selectedId?: string; search: string; filter: Filter; onSearch: (q: string) => void; onFilter: (f: Filter) => void; linkSuffix: string }) {
  const query = useClients({ search, flag: filter === "all" ? undefined : filter });
  return (
    <section aria-label="Clients" className="space-y-3">
      <label className="flex min-h-[2.75rem] items-center gap-2 rounded-xl border border-clay-line dark:border-stadium-700 bg-white dark:bg-stadium-900 px-3.5 shadow-sm focus-within:border-ember-600 focus-within:ring-2 focus-within:ring-ember-300">
        <Search className="h-4 w-4 shrink-0 text-clay-muted dark:text-stadium-400" aria-hidden="true" />
        <span className="sr-only">Search clients by name or phone</span>
        <input type="search" value={search} onChange={(e) => onSearch(e.target.value)} placeholder="Search by name or phone" className="min-h-[2.75rem] w-full bg-transparent text-sm outline-none placeholder:text-clay-subtle dark:placeholder:text-stadium-400" />
      </label>
      <Chips label="Show clients" value={filter} options={FILTERS} onChange={onFilter} />
      <QueryBoundary query={query} errorTitle="We couldn’t load your clients" skeleton={<SkeletonRows rows={6} label="Loading clients" />}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title={search || filter !== "all" ? "No clients match" : "No clients yet"}>{search || filter !== "all" ? "Try a different name, or show everyone." : "Clients assigned to you appear here."}</EmptyState>
          ) : (
            <>
              <p aria-live="polite" className="px-1 text-xs font-semibold uppercase tracking-[0.06em] text-clay-muted dark:text-stadium-400">{rows.length === 1 ? "1 client" : `${rows.length} clients`}</p>
              <ul className="app-surface divide-y divide-clay-line/60 dark:divide-stadium-800/70 p-1.5" aria-label="Your clients">
                {rows.map((r) => (
                  <li key={r.memberId} className="py-0.5 first:pt-0 last:pb-0">
                    <ClientListRow row={r} selected={r.memberId === selectedId} to={`/t/clients/${r.memberId}${linkSuffix}`} />
                  </li>
                ))}
              </ul>
            </>
          )
        }
      </QueryBoundary>
    </section>
  );
}

function ClientListRow({ row: r, selected, to }: { row: ClientRowData; selected: boolean; to: string }) {
  return (
    <Link to={to} aria-current={selected ? "page" : undefined} className={cn("flex min-h-[3.5rem] w-full items-center gap-3 rounded-xl border px-3 py-2 transition-colors", selected ? "border-ember-300/80 bg-ember-50/75 dark:border-ember-500/40 dark:bg-ember-800/25" : "border-transparent hover:bg-clay-canvas/70 dark:hover:bg-stadium-800/60")}>
      <Avatar name={r.name} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{r.name}</span>
        <span className="block truncate text-sm text-clay-muted dark:text-stadium-300">{r.programName ?? "No plan yet"}</span>
        {r.flags.length > 0 && (
          <span className="mt-1 flex flex-wrap gap-1">
            {r.flags.map((f) => (
              <span key={f} className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", FLAG_TONE[f])}>{FLAG_TEXT[f]}</span>
            ))}
          </span>
        )}
      </span>
      <span className="shrink-0 text-right text-sm">
        {r.completionRate === null ? (
          <span className="text-clay-subtle">No data</span>
        ) : (
          <>
            <span className="block font-display text-xl font-extrabold tabular">{Math.round(r.completionRate * 100)}%</span>
            <span className="block text-xs text-clay-muted">{r.lastWorkoutOn ? `Last ${formatDayMonth(r.lastWorkoutOn)}` : "4 weeks"}</span>
          </>
        )}
      </span>
    </Link>
  );
}
