import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { useCommsActions, useCommunications, useRemindOverdue } from "@/api/ownerHooks";
import type { Alert } from "@/api/dashboard";
import { isApiError } from "@/api/errors";
import { Button3D, Button3DLink } from "@/design/Button3D";
import { Sheet } from "@/design/Sheet";
import { useToast } from "@/design/Toast";
import { cn } from "@/lib/format";

/**
 * “Needs attention” as cards: the number, what it is, and a button that does the work. Reminders ask first and say who they go to; everything else opens the list that has the work.
 * The first card is the one to do first (money owed), so it gets the strong button.
 */
export function AlertCards({ alerts, branchId }: { alerts: Alert[]; branchId?: string }) {
  const [asking, setAsking] = useState<Alert | null>(null);
  if (alerts.length === 0) return <p className="flex items-center gap-2 text-clay-muted"><CheckCircle2 className="h-5 w-5 text-status-active-fg" aria-hidden="true" />Nothing needs attention.</p>;
  return (
    <>
      <ul aria-label="Alerts" className="space-y-3">
        {alerts.map((a, i) => (
          <li key={a.kind} className={cn("flex items-center gap-4 rounded-2xl p-3.5", i === 0 ? "bg-clay-canvas ring-1 ring-clay-line" : "bg-clay-canvas")}>
            <span className="font-display text-4xl font-extrabold leading-none tabular" aria-hidden="true">{a.count}</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{a.text}</p>
              <div className="mt-1.5">
                {a.action.kind === "open" ? (
                  <Button3DLink to={a.action.to} variant="white" size="md">{a.action.label}</Button3DLink>
                ) : (
                  <Button3D variant={i === 0 ? "ember" : "white"} size="md" onClick={() => setAsking(a)}>{a.action.label}</Button3D>
                )}
                {a.action.kind !== "open" && <Link to={a.action.to} className="ml-3 inline-flex min-h-[2.75rem] items-center text-sm font-semibold underline underline-offset-4">See the list</Link>}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Sheet open={!!asking} onClose={() => setAsking(null)} label="Send reminders" kind="confirm">
        {asking?.action.kind === "remind_dues" && <DuesConfirm alert={asking} branchId={branchId} onClose={() => setAsking(null)} />}
        {asking?.action.kind === "remind_renewals" && <RenewalConfirm branchId={branchId} onClose={() => setAsking(null)} />}
      </Sheet>
    </>
  );
}

function Actions({ label, busy, disabled, onSend, onClose }: { label: string; busy: boolean; disabled?: boolean; onSend: () => void; onClose: () => void }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Button3D variant="ember" size="md" disabled={busy || disabled} onClick={onSend}>{busy ? "Sending…" : label}</Button3D>
      <Button3D variant="white" size="md" onClick={onClose}>Cancel</Button3D>
    </div>
  );
}

function DuesConfirm({ alert, branchId, onClose }: { alert: Alert; branchId?: string; onClose: () => void }) {
  const remind = useRemindOverdue();
  const toast = useToast();
  const [error, setError] = useState<string>();
  const send = async () => {
    setError(undefined);
    try {
      const r = await remind.mutateAsync({ branchId });
      toast({ title: r.sent ? "Reminders sent" : "No reminders sent", description: `${r.sent} sent${r.cooling ? `, ${r.cooling} had one in the last few days` : ""}${r.notSent ? `, ${r.notSent} couldn’t be emailed` : ""}.`, tone: r.sent ? "success" : "error" });
      onClose();
    } catch (e) { setError(isApiError(e) ? e.message : "We couldn’t send. Try again."); }
  };
  return (
    <div className="space-y-3 p-5">
      <h2 className="text-xl font-bold">Remind {alert.count} {alert.count === 1 ? "member" : "members"}?</h2>
      <p>Each gets one email about their overdue invoice. Anyone who had a reminder in the last few days is skipped. It is written to the audit log.</p>
      {error && <p role="alert" className="rounded-2xl bg-status-danger-bg px-4 py-3 text-sm font-semibold text-status-danger-fg">{error}</p>}
      <Actions label="Send reminders" busy={remind.isPending} onSend={() => void send()} onClose={onClose} />
    </div>
  );
}

function RenewalConfirm({ branchId, onClose }: { branchId?: string; onClose: () => void }) {
  const view = useCommunications({ branchId, limit: 1 });
  const { send } = useCommsActions();
  const toast = useToast();
  const [error, setError] = useState<string>();
  const group = view.data?.audiences.find((a) => a.id === "renewal");
  const go = async () => {
    setError(undefined);
    try {
      const r = await send.mutateAsync({ audience: "renewal", key: `send-${crypto.randomUUID()}`, branchId });
      toast({ title: "Reminders sent", description: `${r.reached} sent${r.failed ? `, ${r.failed} failed (retry them in Communications)` : ""}${r.noEmail + r.optedOut + r.noConsent ? `, ${r.noEmail + r.optedOut + r.noConsent} not sent` : ""}.`, tone: r.failed ? "error" : "success" });
      onClose();
    } catch (e) { setError(isApiError(e) ? e.message : "We couldn’t send. Try again."); }
  };
  if (!group) return <div className="p-5" role="status">{view.isError ? "We couldn’t check who this goes to. Close this and try again." : "Checking who this goes to…"}</div>;
  return (
    <div className="space-y-3 p-5">
      <h2 className="text-xl font-bold">Remind {group.willSend} {group.willSend === 1 ? "member" : "members"} to renew?</h2>
      <p>{group.total - group.willSend > 0 ? `${group.total - group.willSend} more can’t be emailed or turned this off. Each is listed in the log with the reason. ` : ""}It is written to the audit log.</p>
      {error && <p role="alert" className="rounded-2xl bg-status-danger-bg px-4 py-3 text-sm font-semibold text-status-danger-fg">{error}</p>}
      <Actions label={`Send to ${group.willSend}`} busy={send.isPending} disabled={group.willSend === 0} onSend={() => void go()} onClose={onClose} />
    </div>
  );
}
