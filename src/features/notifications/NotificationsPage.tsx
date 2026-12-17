import { NotificationList } from "@/features/notifications/NotificationList";

export default function NotificationsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <p className="text-xs font-semibold tracking-wide text-w-muted">Inbox</p>
        <h1 className="mt-1 font-display text-[2rem] font-extrabold leading-tight tracking-tight text-w-ink">
          Notifications
        </h1>
      </header>
      <NotificationList />
    </div>
  );
}
