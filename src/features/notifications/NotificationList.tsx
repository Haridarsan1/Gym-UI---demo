import { Bell, CheckCheck, MessageCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { isApiError } from "@/api/errors";
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from "@/api/notificationHooks";
import { useOpenWhatsApp } from "@/api/whatsappHooks";
import { useCan, useSession } from "@/app/SessionContext";
import { Button3D, Button3DLink } from "@/design/Button3D";
import { SkeletonRows } from "@/design/Skeleton";
import { EmptyState, ErrorState } from "@/design/States";
import { useToast } from "@/design/Toast";
import { AREA_PATH, areaFor, type Area } from "@/domain/roles";
import { addDays, istDateOf, todayIST } from "@/domain/dates";
import { formatDate, formatTime } from "@/lib/when";
import type { Notification } from "@/domain/types";
import { Link } from "react-router-dom";

function formatNotificationWhen(createdAt: string, today: string): string {
  const day = istDateOf(createdAt);
  const time = formatTime(createdAt);
  if (day === today) return `Today ${time}`;
  if (day === addDays(today, -1)) return `Yesterday ${time}`;
  return `${formatDate(day)}, ${time}`;
}

const NEXT_STEP: Record<Area, { label: string; to: string }> = {
  member: { label: "Go to Home", to: AREA_PATH.member },
  trainer: { label: "Open Today", to: AREA_PATH.trainer },
  desk: { label: "Open check-in", to: AREA_PATH.desk },
  owner: { label: "Open dashboard", to: AREA_PATH.owner },
  admin: { label: "Open gyms", to: AREA_PATH.admin },
};

export function NotificationList({ onNavigate }: { onNavigate?: () => void }) {
  const { session } = useSession();
  const navigate = useNavigate();
  const query = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const canSendWa = useCan()("message.send");
  const openWa = useOpenWhatsApp();
  const toast = useToast();

  const area: Area = session ? areaFor(session.role) : "member";
  const playful = area === "member" || area === "trainer";
  const nextStep = NEXT_STEP[area];

  if (query.isLoading) {
    return <SkeletonRows rows={4} />;
  }

  if (query.isError) {
    return <ErrorState error={query.error} onRetry={() => void query.refetch()} title="Couldn’t load notifications" />;
  }

  const items = query.data ?? [];
  if (items.length === 0) {
    return (
      <EmptyState
        icon={Bell}
        title="You’re all caught up"
        action={
          playful ? (
            <Button3DLink to={nextStep.to} onClick={onNavigate}>
              {nextStep.label}
            </Button3DLink>
          ) : (
            <Link
              to={nextStep.to}
              onClick={onNavigate}
              className="inline-flex min-h-[2.75rem] items-center rounded-xl border border-w-border bg-w-surface px-4 text-sm font-semibold text-w-ink hover:bg-w-surface-alt"
            >
              {nextStep.label}
            </Link>
          )
        }
      >
        New updates about bookings, plans, and reviews show up here.
      </EmptyState>
    );
  }

  const today = todayIST(new Date());
  const todayItems = items.filter((n) => istDateOf(n.createdAt) === today);
  const earlierItems = items.filter((n) => istDateOf(n.createdAt) !== today);
  const unreadCount = items.filter((n) => n.readAt === null).length;

  const openItem = (n: Notification) => {
    if (n.readAt === null) {
      markRead.mutate(n.id);
    }
    onNavigate?.();
    navigate(n.link);
  };

  const renderGroup = (heading: string, list: Notification[]) => {
    if (list.length === 0) return null;
    return (
      <section className="space-y-2" aria-label={heading}>
        <h2 className="text-xs font-bold tracking-wide text-w-muted">{heading}</h2>
        <ul className="divide-y divide-w-border overflow-hidden rounded-2xl border border-w-border bg-w-surface">
          {list.map((n) => {
            const unread = n.readAt === null;
            const bookingId =
              !playful && canSendWa && n.kind === "booking_made" && n.sourceKey?.startsWith("booking_made:")
                ? n.sourceKey.slice("booking_made:".length)
                : null;
            return (
              <li key={n.id} className="flex flex-wrap items-center gap-2 pr-2">
                <button
                  type="button"
                  onClick={() => openItem(n)}
                  className="flex min-h-[3.25rem] min-w-0 flex-1 items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-w-surface-alt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-w-accent"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${unread ? "bg-w-accent" : "bg-transparent"}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm text-w-ink ${unread ? "font-bold" : "font-medium"}`}>
                      {n.title}
                    </span>
                    {n.body ? (
                      <span className="mt-0.5 block text-xs text-w-muted">{n.body}</span>
                    ) : null}
                    <span className="mt-1 block text-[11px] text-w-muted">
                      {formatNotificationWhen(n.createdAt, today)}
                    </span>
                  </span>
                </button>
                {bookingId ? (
                  <button
                    type="button"
                    disabled={openWa.isPending}
                    onClick={() => {
                      void openWa
                        .mutateAsync({ kind: "booking_confirmed", bookingId })
                        .then((res) => window.open(res.url, "_blank", "noopener"))
                        .catch((err) =>
                          toast({
                            title: "Couldn’t open WhatsApp",
                            description: isApiError(err) ? err.message : "Try again.",
                            tone: "error",
                          }),
                        );
                    }}
                    className="inline-flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-xl border border-w-border bg-w-surface px-3 text-xs font-semibold text-w-ink transition-colors hover:bg-w-surface-alt disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Send on WhatsApp
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-w-muted">
          {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
        </p>
        {playful ? (
          <Button3D
            variant="white"
            disabled={unreadCount === 0 || markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark all as read
          </Button3D>
        ) : (
          <button
            type="button"
            disabled={unreadCount === 0 || markAll.isPending}
            onClick={() => markAll.mutate()}
            className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-xl border border-w-border bg-w-surface px-3.5 text-sm font-semibold text-w-ink transition-colors hover:bg-w-surface-alt disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark all as read
          </button>
        )}
      </div>
      {renderGroup("Today", todayItems)}
      {renderGroup("Earlier", earlierItems)}
    </div>
  );
}
