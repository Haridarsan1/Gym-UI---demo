import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { HandCoins, ReceiptText, ScanLine, Search, UserPlus, Users } from "lucide-react";
import { useMe } from "@/api/hooks";
import { useCheckInActions, useMemberSearch, useTodayCheckIns } from "@/api/deskHooks";
import type { CheckInOutcome, MemberHit } from "@/api/checkin";
import { isApiError } from "@/api/errors";
import { Avatar } from "@/design/Avatar";
import { Button3D } from "@/design/Button3D";
import { QueryBoundary } from "@/design/QueryBoundary";
import { Sheet } from "@/design/Sheet";
import { SkeletonRows } from "@/design/Skeleton";
import { useBranch } from "@/design/shells/BranchContext";
import { useShortcut } from "@/design/useShortcut";
import { Result } from "@/features/desk/checkin/Result";
import { formatTime } from "@/lib/when";
import { cn } from "@/lib/format";

/** The scanner and its camera code load only when it is opened. */
const Scanner = lazy(() => import("@/features/desk/scan/Scanner"));

const newKey = () => `ck-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}${Math.random().toString(36).slice(2)}`}`;

const RESULT_WORDS = { allowed: "In", allowed_with_dues: "In, payment due", repeat_scan: "Repeat scan", override: "Override", denied: "Turned away" } as const;

/**
 * Check-in (M05), the front desk’s home. Search for a member (or scan their pass) and the answer is on screen at once: large, plain, and
 * readable from across the counter. Today’s check-ins stay beside it and refresh by themselves. Keys: “/” search, “s” scan, “n” next member.
 * The desk works in one branch at a time: the branch switcher decides, or the list below when a person has more than one.
 */
export default function CheckIn() {
  const me = useMe();
  const { branchId: chosen } = useBranch();
  const branches = me.data?.branches ?? [];
  const [local, setLocal] = useState<string>();
  const branchId = chosen !== "all" ? chosen : (local ?? branches[0]?.id);
  const { checkIn } = useCheckInActions();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [outcome, setOutcome] = useState<CheckInOutcome | null>(null);
  const [error, setError] = useState<string>();
  const [scanning, setScanning] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const search = useMemberSearch(q);
  const hits = q.trim().length >= 2 ? (search.data ?? []) : [];

  useEffect(() => setActive(0), [q]);
  const focusSearch = useCallback(() => input.current?.focus(), []);
  const next = useCallback(() => { setOutcome(null); setError(undefined); setQ(""); focusSearch(); }, [focusSearch]);

  const run = useCallback(async (who: { memberId?: string; token?: string }, method: "desk" | "qr") => {
    if (!branchId) return;
    setError(undefined);
    try {
      setOutcome(await checkIn.mutateAsync({ ...who, branchId, method, key: newKey() }));
      setQ("");
    } catch (e) {
      setError(isApiError(e) ? e.message : "We couldn’t check them in. Try again.");
    }
  }, [branchId, checkIn]);

  useShortcut("/", focusSearch);
  useShortcut("s", () => setScanning(true));
  useShortcut("n", next, !!outcome);

  const pick = (h: MemberHit) => void run({ memberId: h.memberId }, "desk");
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(hits.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Enter" && hits[active]) { e.preventDefault(); pick(hits[active]!); }
    else if (e.key === "Escape") { setQ(""); }
  };

  const onToken = useCallback((token: string) => { setScanning(false); void run({ token }, "qr"); }, [run]);
  const onCode = useCallback(async (code: string) => {
    setScanning(false);
    setQ(code);
  }, []);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[1.75rem] font-bold tracking-tight lg:text-[2.125rem]">Check-in</h1>
          <p className="text-sm text-clay-muted dark:text-stadium-300">Search by name or phone, or scan a member’s pass.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Desk quick actions" className="flex flex-wrap gap-2">
            <Link to="/desk/new" className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border border-clay-line dark:border-stadium-700 bg-white dark:bg-stadium-900 px-3 text-sm font-semibold text-clay-ink dark:text-clay-canvas shadow-sm transition-colors hover:bg-clay-canvas dark:hover:bg-stadium-800">
              <UserPlus className="h-4 w-4 text-ember-600 dark:text-ember-400" aria-hidden="true" />
              New member
            </Link>
            <Link to="/desk/members" className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border border-clay-line dark:border-stadium-700 bg-white dark:bg-stadium-900 px-3 text-sm font-semibold text-clay-ink dark:text-clay-canvas shadow-sm transition-colors hover:bg-clay-canvas dark:hover:bg-stadium-800">
              <Users className="h-4 w-4 text-clay-muted dark:text-stadium-400" aria-hidden="true" />
              Members
            </Link>
            <Link to="/desk/payments/new" className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border border-clay-line dark:border-stadium-700 bg-white dark:bg-stadium-900 px-3 text-sm font-semibold text-clay-ink dark:text-clay-canvas shadow-sm transition-colors hover:bg-clay-canvas dark:hover:bg-stadium-800">
              <HandCoins className="h-4 w-4 text-clay-muted dark:text-stadium-400" aria-hidden="true" />
              Collect payment
            </Link>
            <Link to="/desk/dues" className="inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-xl border border-clay-line dark:border-stadium-700 bg-white dark:bg-stadium-900 px-3 text-sm font-semibold text-clay-ink dark:text-clay-canvas shadow-sm transition-colors hover:bg-clay-canvas dark:hover:bg-stadium-800">
              <ReceiptText className="h-4 w-4 text-clay-muted dark:text-stadium-400" aria-hidden="true" />
              Dues
            </Link>
          </nav>
          {chosen === "all" && branches.length > 1 && (
            <label className="flex items-center gap-2 text-sm font-semibold">
              Branch
              <select value={branchId} onChange={(e) => setLocal(e.target.value)} className="h-11 rounded-xl border border-clay-line dark:border-stadium-700 bg-white dark:bg-stadium-900 px-3 text-clay-ink dark:text-clay-canvas">
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
          )}
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-4">
          <section aria-label="Find a member" className="app-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-3">
              <label className="relative min-w-[14rem] flex-1">
                <span className="sr-only">Search members by name or phone</span>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-clay-muted dark:text-stadium-400" aria-hidden="true" />
                <input ref={input} type="search" role="combobox" aria-expanded={hits.length > 0} aria-controls="hits" aria-activedescendant={hits[active] ? `hit-${hits[active]!.memberId}` : undefined} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} autoFocus autoComplete="off" placeholder="Name or phone number" className="h-13 min-h-[3.25rem] w-full rounded-xl border border-clay-line dark:border-stadium-700 bg-white dark:bg-stadium-900 pl-11 pr-3 text-base text-clay-ink dark:text-clay-canvas shadow-sm focus:border-ember-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-ember-300" />
              </label>
              <Button3D variant="ember" size="lg" onClick={() => setScanning(true)}>
                <ScanLine className="h-5 w-5" aria-hidden="true" />
                Scan QR
              </Button3D>
            </div>
            <p className="mt-2 hidden text-xs text-clay-muted dark:text-stadium-400 md:block">Press <kbd className="rounded border border-clay-line dark:border-stadium-700 bg-clay-canvas dark:bg-stadium-800 px-1.5 py-0.5 font-sans">/</kbd> to search, <kbd className="rounded border border-clay-line dark:border-stadium-700 bg-clay-canvas dark:bg-stadium-800 px-1.5 py-0.5 font-sans">S</kbd> to scan, <kbd className="rounded border border-clay-line dark:border-stadium-700 bg-clay-canvas dark:bg-stadium-800 px-1.5 py-0.5 font-sans">Enter</kbd> to check in the highlighted member.</p>
            {q.trim().length >= 2 && (
              <ul id="hits" role="listbox" aria-label="Matching members" className="mt-3 divide-y divide-clay-line/70 dark:divide-stadium-800 overflow-hidden rounded-xl border border-clay-line dark:border-stadium-700 bg-white dark:bg-stadium-900">
                {hits.length === 0 && !search.isFetching && <li className="px-4 py-3 text-sm text-clay-muted dark:text-stadium-300">No member matches “{q.trim()}” at this branch. Check the spelling, or register them in New member.</li>}
                {hits.map((h, i) => (
                  <li key={h.memberId} id={`hit-${h.memberId}`} role="option" aria-selected={i === active}>
                    <button type="button" onClick={() => pick(h)} disabled={checkIn.isPending} className={cn("flex min-h-[3.5rem] w-full cursor-pointer items-center gap-3 px-4 py-2 text-left transition-colors", i === active ? "bg-ember-50 dark:bg-ember-800/30" : "hover:bg-clay-canvas/70 dark:hover:bg-stadium-800/60")}>
                      <Avatar name={h.name} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{h.name}</span>
                        <span className="block truncate text-sm text-clay-muted dark:text-stadium-300">{h.phone}{h.planName ? `, ${h.planName}` : ""}</span>
                      </span>
                      <span className="shrink-0 text-sm font-bold text-ember-700 dark:text-ember-400">Check in</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {error && <p role="alert" className="mt-3 rounded-xl bg-status-danger-bg px-4 py-3 text-sm font-semibold text-status-danger-fg">{error}</p>}
          </section>

          {outcome ? <Result key={outcome.checkInId} r={outcome} onNext={next} onOutcome={setOutcome} /> : (
            <section className="app-surface-muted grid place-items-center px-6 py-9 text-center text-clay-muted dark:text-stadium-300" aria-label="Waiting for a member">
              <div>
                <ScanLine className="mx-auto h-8 w-8 text-clay-muted dark:text-stadium-400" aria-hidden="true" />
                <p className="mt-2.5 text-lg font-semibold text-clay-ink dark:text-white">Ready for the next member</p>
                <p className="mt-1 text-sm">Search by name or phone, or scan their pass. The answer shows here.</p>
              </div>
            </section>
          )}
        </div>

        <TodayList branchId={branchId} />
      </div>

      <Sheet open={scanning} onClose={() => setScanning(false)} label="Scan a pass" className="p-5">
        <h2 className="text-xl font-bold">Scan a pass</h2>
        <div className="mt-3">
          <Suspense fallback={<SkeletonRows rows={3} />}>
            {scanning && <Scanner onToken={onToken} onCode={(c) => void onCode(c)} />}
          </Suspense>
        </div>
      </Sheet>
    </div>
  );
}

function TodayList({ branchId }: { branchId?: string }) {
  const query = useTodayCheckIns(branchId);
  return (
    <section aria-labelledby="today-title" className="app-surface min-w-0 p-4 sm:p-5">
      <h2 id="today-title" className="text-base font-bold tracking-tight">Today’s check-ins</h2>
      <QueryBoundary query={query} errorTitle="We couldn’t load today’s check-ins" skeleton={<SkeletonRows rows={5} />}>
        {(t) => (
          <>
            <p className="mt-1 text-sm text-clay-muted dark:text-stadium-300" aria-live="polite">{t.branchName}: {t.entered} in{t.denied ? `, ${t.denied} turned away` : ""}{t.overrides ? `, ${t.overrides} by override` : ""}</p>
            {t.rows.length === 0 ? <p className="mt-3 text-sm text-clay-muted dark:text-stadium-400">Nobody has checked in yet today.</p> : (
              <ul aria-label="Today’s check-ins" className="mt-3 max-h-[32rem] divide-y divide-clay-line/70 dark:divide-stadium-800 overflow-y-auto">
                {t.rows.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{r.name}</span>
                      <span className="block truncate text-xs text-clay-muted dark:text-stadium-400">{formatTime(r.at)}, {r.method === "qr" ? "scanned" : "at the desk"}{r.note ? `, ${r.note}` : ""}</span>
                    </span>
                    <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold", r.result === "denied" ? "bg-status-danger-bg text-status-danger-fg" : r.result === "allowed" ? "bg-status-active-bg text-status-active-fg" : "bg-lilac-100 text-lilac-700")}>{RESULT_WORDS[r.result]}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </QueryBoundary>
    </section>
  );
}
