import { lazy, Suspense, useState } from "react";
import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useUnreadNotificationCount } from "@/api/notificationHooks";
import { Tooltip } from "@/design/Tooltip";
import { AREA_PATH, type Area } from "@/domain/roles";

const NotificationsSheet = lazy(() => import("@/features/notifications/NotificationsSheet"));

export function NotificationBell({ area }: { area: Area }) {
  const navigate = useNavigate();
  const unreadQuery = useUnreadNotificationCount();
  const unread = unreadQuery.data ?? 0;
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetSeen, setSheetSeen] = useState(false);

  const label = unread > 0 ? `Notifications, ${unread} unread` : "Notifications";

  const handleClick = () => {
    if (typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches) {
      setSheetSeen(true);
      setSheetOpen(true);
      return;
    }
    navigate(`${AREA_PATH[area]}/notifications`);
  };

  return (
    <>
      <Tooltip label={label} align="end">
        <button
          type="button"
          onClick={handleClick}
          aria-label={label}
          className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-w-border bg-w-surface text-w-ink shadow-sm transition-colors hover:border-w-border-strong"
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-w-accent px-1 text-[0.6875rem] font-bold leading-none text-white"
            >
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
      </Tooltip>
      {sheetSeen && (
        <Suspense fallback={null}>
          <NotificationsSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
