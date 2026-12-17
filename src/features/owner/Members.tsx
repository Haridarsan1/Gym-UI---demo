import { useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Filter, Mail, Search, Send, UserPlus, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { useBranches, useCommsActions, useRemindOverdue } from "@/api/ownerHooks";
import { useMembers } from "@/api/hooks";
import { isApiError } from "@/api/errors";
import type { MemberListItem } from "@/api/members";
import { useCan, useSession } from "@/app/SessionContext";
import { Avatar } from "@/design/Avatar";
import { Button3D } from "@/design/Button3D";
import { QueryBoundary } from "@/design/QueryBoundary";
import { Sheet } from "@/design/Sheet";
import { SkeletonRows } from "@/design/Skeleton";
import { EmptyState } from "@/design/States";
import { MembershipStatusPill } from "@/design/StatusPills";
import { useToast } from "@/design/Toast";
import { Column, ResponsiveTable } from "@/design/layout/ResponsiveTable";
import { useBranch } from "@/design/shells/BranchContext";
import type { Membership } from "@/domain/types";
import { formatDate } from "@/lib/when";

type StatusFilter = "all" | Membership["status"] | "none";

function SelectionCheckbox({
  checked,
  onChange,
  ariaLabel,
  labelText,
  className = "",
}: {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
  labelText?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-w-accent/40 lg:min-h-0 lg:min-w-0 lg:h-6 lg:w-6 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
          checked ? "border-w-accent bg-w-accent text-white" : "border-w-border bg-w-surface"
        }`}
      >
        {checked && <Check className="h-3 w-3 stroke-[3]" />}
      </span>
      {labelText ? <span className="text-xs font-semibold text-w-muted">{labelText}</span> : null}
    </button>
  );
}

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "frozen", label: "Frozen" },
  { value: "pending", label: "Pending payment" },
  { value: "expired", label: "Expired" },
  { value: "canceled", label: "Cancelled" },
  { value: "none", label: "No membership" },
];

const PAGE_SIZE = 25;
const newKey = () => `bulk-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;

/** Owner and branch manager: full member directory with search, branch/status filters, and bulk actions (M02). */
export default function Members() {
  const { session } = useSession();
  const may = useCan();
  const { branchId: shellBranch } = useBranch();
  const branchesQuery = useBranches();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [branchFilter, setBranchFilter] = useState<string>(shellBranch);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);
  const [inviting, setInviting] = useState(false);
  const toast = useToast();
  const remindOverdue = useRemindOverdue();
  const comms = useCommsActions();

  const effectiveBranch = branchFilter === "all" ? undefined : branchFilter;
  const membersQuery = useMembers({
    search: search.trim() || undefined,
    branchId: effectiveBranch,
    status: status === "all" ? undefined : status,
    page,
    pageSize: PAGE_SIZE,
  });

  const allowedBranches = useMemo(() => {
    const all = branchesQuery.data?.branches ?? [];
    if (!session || session.role === "owner") return all;
    return all.filter((b) => session.branchIds.includes(b.id));
  }, [branchesQuery.data, session]);

  const canInvite = may("message.send", { tenantId: session?.tenantId ?? undefined, branchId: effectiveBranch });
  const canComms = may("communication.manage", { tenantId: session?.tenantId ?? undefined, branchId: effectiveBranch });

  const rows = membersQuery.data?.rows ?? [];
  const total = membersQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const allOnPageSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const toggleAllOnPage = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        for (const r of rows) next.delete(r.id);
      } else {
        for (const r of rows) next.add(r.id);
      }
      return next;
    });
  };

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkInvite = async () => {
    if (selected.size === 0 || inviting) return;
    setInviting(true);
    try {
      const { inviteMembers } = await import("@/api/memberInvites");
      const res = await inviteMembers(session, { memberIds: [...selected], key: newKey() });
      toast({
        title: `Invites processed: ${res.sent} sent`,
        description: res.skipped.length > 0 ? `${res.skipped.length} skipped (already joined or missing email).` : undefined,
        tone: "success",
      });
      setSelected(new Set());
    } catch (e) {
      toast({ title: "Couldn’t send invites", description: isApiError(e) ? e.message : "Try again.", tone: "error" });
    } finally {
      setInviting(false);
    }
  };

  const handleRemindOverdue = async () => {
    try {
      const res = await remindOverdue.mutateAsync({ branchId: effectiveBranch });
      toast({
        title: res.sent > 0 ? `Sent ${res.sent} overdue ${res.sent === 1 ? "reminder" : "reminders"}` : "No overdue reminders to send",
        tone: res.sent > 0 ? "success" : "info",
      });
    } catch (e) {
      toast({ title: "Couldn’t send reminders", description: isApiError(e) ? e.message : "Try again.", tone: "error" });
    }
  };

  const handleGroupSend = async (audience: "renewal" | "inactive" | "offers") => {
    try {
      const res = await comms.send.mutateAsync({ audience, branchId: effectiveBranch, key: newKey() });
      setGroupOpen(false);
      toast({
        title: `Sent to ${res.reached} ${res.reached === 1 ? "member" : "members"}`,
        description: res.optedOut || res.noConsent ? `${res.optedOut + res.noConsent} skipped by preferences or consent.` : undefined,
        tone: "success",
      });
    } catch (e) {
      toast({ title: "Couldn’t send message", description: isApiError(e) ? e.message : "Try again.", tone: "error" });
    }
  };

  const activeFilterCount = (status !== "all" ? 1 : 0) + (branchFilter !== "all" && allowedBranches.length > 1 ? 1 : 0);

  const columns: Column<MemberListItem>[] = [
    {
      key: "select",
      header: (
        <SelectionCheckbox
          ariaLabel="Select all members on this page"
          checked={allOnPageSelected}
          onChange={toggleAllOnPage}
        />
      ) as unknown as string,
      hideOnPhone: true,
      cell: (m) => (
        <SelectionCheckbox
          ariaLabel={`Select ${m.name}`}
          checked={selected.has(m.id)}
          onChange={() => toggleOne(m.id)}
        />
      ),
    },
    {
      key: "member",
      header: "Member",
      primary: true,
      cell: (m) => (
        <div className="flex items-center gap-3">
          <Avatar name={m.name} className="h-9 w-9 shrink-0 text-xs" />
          <div className="min-w-0">
            <Link
              to={`/desk/members/${m.id}`}
              className="inline-flex min-h-11 min-w-11 max-w-full items-center px-1 -mx-1 py-2 font-semibold text-w-ink hover:text-w-accent-fg hover:underline lg:min-h-0 lg:min-w-0 lg:px-0 lg:mx-0 lg:py-0"
            >
              <span className="truncate">{m.name}</span>
            </Link>
            <p className="text-xs text-w-muted">{m.phone}</p>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (m) =>
        m.membershipStatus === "none" ? (
          <span className="inline-flex rounded-full border border-w-border bg-w-surface-alt px-2.5 py-0.5 text-xs font-semibold text-w-muted">
            No membership
          </span>
        ) : (
          <MembershipStatusPill status={m.membershipStatus} />
        ),
    },
    {
      key: "plan",
      header: "Plan",
      cell: (m) => (
        <span className="text-sm text-w-ink">
          {m.planName ?? "–"}
          {m.endsOn ? <span className="block text-xs text-w-muted">Ends {formatDate(m.endsOn)}</span> : null}
        </span>
      ),
    },
    {
      key: "branch",
      header: "Branch",
      cell: (m) => <span className="text-sm text-w-muted">{m.branchName}</span>,
    },
    {
      key: "trainer",
      header: "Trainer",
      hideOnPhone: true,
      cell: (m) => <span className="text-sm text-w-muted">{m.trainerName ?? "Unassigned"}</span>,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      action: true,
      cell: (m) => (
        <div className="flex items-center justify-end gap-2">
          <SelectionCheckbox
            ariaLabel={`Select ${m.name}`}
            checked={selected.has(m.id)}
            onChange={() => toggleOne(m.id)}
            labelText="Select"
            className="px-2 sm:hidden"
          />
          <Link
            to={`/desk/members/${m.id}`}
            className="inline-flex min-h-[2.75rem] items-center rounded-xl border border-w-border bg-w-surface px-3 text-xs font-semibold text-w-ink hover:bg-w-surface-alt"
          >
            Open
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-20 sm:pb-0">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-w-muted">Directory and bulk actions</p>
          <h1 className="mt-1 font-display text-[2rem] font-extrabold leading-tight tracking-tight text-w-ink">Members</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {canComms && (
            <>
              <Button3D variant="white" onClick={() => void handleRemindOverdue()} disabled={remindOverdue.isPending}>
                <Mail className="h-4 w-4" aria-hidden="true" />
                Remind overdue
              </Button3D>
              <Button3D variant="white" onClick={() => setGroupOpen(true)}>
                <Send className="h-4 w-4" aria-hidden="true" />
                Send group email
              </Button3D>
            </>
          )}
        </div>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-w-muted" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name or mobile"
            aria-label="Search members"
            className="h-11 w-full rounded-xl border border-w-border bg-w-surface pl-10 pr-4 text-sm text-w-ink placeholder:text-w-muted focus:border-w-accent focus:outline-none"
          />
        </label>

        <div className="hidden items-center gap-2 sm:flex">
          {allowedBranches.length > 1 && (
            <select
              aria-label="Filter by branch"
              value={branchFilter}
              onChange={(e) => {
                setBranchFilter(e.target.value);
                setPage(1);
              }}
              className="h-11 rounded-xl border border-w-border bg-w-surface px-3 text-sm font-semibold text-w-ink"
            >
              <option value="all">All branches</option>
              {allowedBranches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          )}
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as StatusFilter);
              setPage(1);
            }}
            className="h-11 rounded-xl border border-w-border bg-w-surface px-3 text-sm font-semibold text-w-ink"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        <Button3D variant="white" className="sm:hidden" onClick={() => setFiltersOpen(true)}>
          <Filter className="h-4 w-4" aria-hidden="true" />
          Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
        </Button3D>
      </div>

      {selected.size > 0 && (
        <div role="region" aria-label="Bulk actions" className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-w-border bg-w-surface px-4 py-3 shadow-sm">
          <p className="text-sm font-bold text-w-ink">
            {selected.size} {selected.size === 1 ? "member" : "members"} selected
          </p>
          <div className="flex flex-wrap gap-2">
            {canInvite && (
              <Button3D onClick={() => void handleBulkInvite()} disabled={inviting}>
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                {inviting ? "Sending…" : "Send app invite"}
              </Button3D>
            )}
            <Button3D variant="white" onClick={() => setSelected(new Set())}>
              Clear
            </Button3D>
          </div>
        </div>
      )}

      <QueryBoundary query={membersQuery} errorTitle="We couldn’t load members" skeleton={<SkeletonRows rows={6} label="Loading members" />}>
        {(data) =>
          data.rows.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No members match"
              action={
                search || status !== "all" || branchFilter !== "all" ? (
                  <Button3D
                    variant="white"
                    onClick={() => {
                      setSearch("");
                      setStatus("all");
                      setBranchFilter("all");
                      setPage(1);
                    }}
                  >
                    Clear filters
                  </Button3D>
                ) : undefined
              }
            >
              Try a different name, mobile number, or status filter.
            </EmptyState>
          ) : (
            <div className="space-y-4">
              <ResponsiveTable
                rows={data.rows}
                columns={columns}
                rowKey={(m) => m.id}
                cardIsLink
                caption="Members directory"
              />
              <div className="flex items-center justify-between gap-3 text-sm text-w-muted">
                <span>
                  Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, data.total)} of {data.total}
                </span>
                {totalPages > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      aria-label="Previous page"
                      className="grid h-11 w-11 place-items-center rounded-xl border border-w-border bg-w-surface text-w-ink disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="font-semibold text-w-ink">
                      {page} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      aria-label="Next page"
                      className="grid h-11 w-11 place-items-center rounded-xl border border-w-border bg-w-surface text-w-ink disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        }
      </QueryBoundary>

      <Sheet open={filtersOpen} onClose={() => setFiltersOpen(false)} label="Filter members" className="space-y-4 p-5">
        <h2 className="text-lg font-bold text-w-ink">Filter members</h2>
        {allowedBranches.length > 1 && (
          <label className="block">
            <span className="text-sm font-semibold text-w-ink">Branch</span>
            <select
              value={branchFilter}
              onChange={(e) => {
                setBranchFilter(e.target.value);
                setPage(1);
              }}
              className="mt-1 h-11 w-full rounded-xl border border-w-border bg-w-surface px-3 text-sm font-semibold text-w-ink"
            >
              <option value="all">All branches</option>
              {allowedBranches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </label>
        )}
        <label className="block">
          <span className="text-sm font-semibold text-w-ink">Membership status</span>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as StatusFilter);
              setPage(1);
            }}
            className="mt-1 h-11 w-full rounded-xl border border-w-border bg-w-surface px-3 text-sm font-semibold text-w-ink"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        <Button3D className="w-full" onClick={() => setFiltersOpen(false)}>
          Done
        </Button3D>
      </Sheet>

      <Sheet open={groupOpen} onClose={() => !comms.send.isPending && setGroupOpen(false)} label="Send group email" className="space-y-3 p-5">
        <h2 className="text-lg font-bold text-w-ink">Send group email</h2>
        <p className="text-sm text-w-muted">Sends to members who have an email address and haven’t opted out.</p>
        <div className="space-y-2.5">
          <Button3D variant="white" className="w-full justify-start" disabled={comms.send.isPending} onClick={() => void handleGroupSend("renewal")}>
            Renewal reminders (expiring soon)
          </Button3D>
          <Button3D variant="white" className="w-full justify-start" disabled={comms.send.isPending} onClick={() => void handleGroupSend("inactive")}>
            Check-in nudge (quiet spell)
          </Button3D>
          <Button3D variant="white" className="w-full justify-start" disabled={comms.send.isPending} onClick={() => void handleGroupSend("offers")}>
            Offers and news (with consent)
          </Button3D>
        </div>
      </Sheet>
    </div>
  );
}
