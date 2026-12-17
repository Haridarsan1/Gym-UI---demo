import { useState } from "react";
import { Receipt, Sparkles, Ticket, Wallet } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useMembership } from "@/api";
import type { MembershipData } from "@/api";
import { usePresenter } from "@/app/presenter";
import { Button3D } from "@/design/Button3D";
import { QueryBoundary } from "@/design/QueryBoundary";
import { SkeletonCard, SkeletonRows } from "@/design/Skeleton";
import { EmptyState } from "@/design/States";
import { AutoRenewCard } from "@/features/member/membership/AutoRenew";
import { CheckoutSheet, type Intent } from "@/features/member/membership/CheckoutSheet";
import { CurrentCard } from "@/features/member/membership/CurrentCard";
import { DemoPanel } from "@/features/member/membership/DemoPanel";
import { InvoiceList, PaymentHistory } from "@/features/member/membership/Lists";
import { Chips } from "@/features/member/progress/MetricCard";
import { formatRupees, formatWeekdayDate } from "@/lib/when";

/** Membership: the plan, paying, renewing, buying sessions, auto-renew, invoices, payments and receipts. */
export default function Membership() {
  const query = useMembership();
  return (
    <div className="space-y-6">
      <QueryBoundary query={query} errorTitle="We couldn’t load your membership" skeleton={<MembershipSkeleton />}>
        {(d) => <MembershipContent d={d} />}
      </QueryBoundary>
    </div>
  );
}

function intentFrom(params: URLSearchParams): Intent | null {
  const pay = params.get("pay");
  if (pay) return { kind: "invoice", invoiceId: pay };
  if (params.get("renew")) return { kind: "renewal" };
  if (params.get("buy") === "sessions") return { kind: "sessions" };
  return null;
}

function MembershipContent({ d }: { d: MembershipData }) {
  const presenter = usePresenter();
  const [params, setParams] = useSearchParams();
  const [intent, setIntent] = useState<Intent | null>(() => intentFrom(params));
  const [tab, setTab] = useState<"invoices" | "payments">("invoices");
  const close = () => {
    setIntent(null);
    for (const k of ["pay", "renew", "buy"]) params.delete(k);
    setParams(params, { replace: true });
  };
  const m = d.current;
  const canRenew = d.renewal.options.length > 0;
  const shownInvoices = d.invoices.filter((i) => i.status !== "void");

  return (
    <div className="space-y-6">
      <header className="relative overflow-hidden rounded-[1.75rem] border border-w-border bg-[#141210] p-6 text-white shadow-lg sm:p-8 dark:ring-1 dark:ring-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-60 w-60 rounded-full bg-[#fc5200]/20 blur-3xl"
        />
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-0.5 text-xs font-semibold text-white/90">
              <span className="h-2 w-2 rounded-full bg-[#fc5200]" aria-hidden="true" />
              <span>{formatWeekdayDate(d.today)}</span>
            </div>
            <h1 className="mt-2 font-display text-[2.35rem] font-extrabold leading-[0.95] tracking-tight text-white sm:text-[3rem]">
              Membership
            </h1>
            <p className="mt-2 text-sm text-white/80">
              {m ? `${m.planName}, billing, renewals, and session credits.` : "Your plan, invoices, and receipts."}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:min-w-[17rem]">
            <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <dt className="text-[0.7rem] font-semibold text-white/70">Session credits</dt>
              <dd className="mt-0.5 font-display text-2xl font-extrabold text-white tabular">{d.credits.available}</dd>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <dt className="text-[0.7rem] font-semibold text-white/70">Days left</dt>
              <dd className="mt-0.5 font-display text-2xl font-extrabold text-white tabular">{m?.daysLeft !== undefined && m.daysLeft >= 0 && m.status !== "canceled" ? m.daysLeft : "–"}</dd>
            </div>
          </dl>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
        <div className="min-w-0 space-y-5">
          {d.dues && (
            <aside aria-label="Payment due" className="rounded-[1.25rem] border border-status-pending-fg/20 bg-status-pending-bg px-5 py-4 text-status-pending-fg">
              <div className="flex items-start gap-3">
                <Receipt className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <p className="text-[0.95rem] font-medium">
                  {d.dues.overdue ? "Overdue: " : ""}You have {formatRupees(d.dues.totalDuePaise)} to pay{d.dues.totalDuePaise !== d.dues.duePaise ? `, starting with invoice ${d.dues.number} of ${formatRupees(d.dues.duePaise)}` : ` on invoice ${d.dues.number}`}.
                </p>
              </div>
              <Button3D className="mt-3 w-full" onClick={() => setIntent({ kind: "invoice", invoiceId: d.dues!.invoiceId })}>
                Pay {formatRupees(d.dues.duePaise)}
              </Button3D>
            </aside>
          )}

          {m ? (
            <CurrentCard d={d} />
          ) : (
            <EmptyState icon={Wallet} title="No membership yet">
              Ask the front desk to set up your membership. Your invoices and receipts will appear here.
            </EmptyState>
          )}

          {m && (
            <section aria-label="Renew or buy" className="space-y-3">
              <Button3D size="lg" className="w-full" disabled={!canRenew} onClick={() => setIntent({ kind: "renewal" })}>
                <Sparkles className="h-5 w-5" aria-hidden="true" />
                Renew membership
              </Button3D>
              {!canRenew && d.renewal.blockedReason && <p className="px-1 text-sm text-w-muted">{d.renewal.blockedReason}</p>}
              <div className="w-card flex flex-col gap-3 p-4 sm:p-5 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between">
                <div>
                  <p className="font-bold text-w-ink">Training sessions</p>
                  <p className="text-sm text-w-muted">
                    {d.credits.available} {d.credits.available === 1 ? "session" : "sessions"} left{d.credits.reserved ? `, ${d.credits.reserved} held for bookings` : ""}
                  </p>
                </div>
                <Button3D variant="white" disabled={!!d.sessions.blockedReason} onClick={() => setIntent({ kind: "sessions" })}>
                  <Ticket className="h-5 w-5" aria-hidden="true" />
                  Buy more sessions
                </Button3D>
              </div>
            </section>
          )}

          {m && <AutoRenewCard d={d} />}
        </div>

        <div className="min-w-0 space-y-5">
          <Chips
            label="Money"
            value={tab}
            options={[{ value: "invoices", label: `Invoices (${shownInvoices.length})` }, { value: "payments", label: `Payments (${d.payments.length})` }]}
            onChange={setTab}
          />
          {tab === "invoices" ? <InvoiceList invoices={d.invoices} /> : <PaymentHistory payments={d.payments} />}

          {presenter && <DemoPanel d={d} />}
        </div>

        <CheckoutSheet intent={intent} d={d} onClose={close} />
      </div>
    </div>
  );
}

function MembershipSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading your membership">
      <SkeletonCard />
      <SkeletonRows rows={3} />
    </div>
  );
}
