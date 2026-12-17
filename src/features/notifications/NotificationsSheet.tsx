import { X } from "lucide-react";
import { Sheet } from "@/design/Sheet";
import { NotificationList } from "@/features/notifications/NotificationList";

export default function NotificationsSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} label="Notifications" className="w-full sm:max-w-md">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-w-border px-5 py-4">
          <h2 className="font-display text-xl font-bold text-w-ink">Notifications</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-w-muted hover:bg-w-surface-alt hover:text-w-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          <NotificationList onNavigate={onClose} />
        </div>
      </div>
    </Sheet>
  );
}
