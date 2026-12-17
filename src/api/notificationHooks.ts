import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/app/SessionContext";
import {
  getUnreadNotificationCount,
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/api/notifications";

export function useNotifications(opts?: { limit?: number; offset?: number }) {
  const { session } = useSession();
  return useQuery({
    queryKey: ["notifications", session?.userId, opts?.limit ?? 50, opts?.offset ?? 0],
    queryFn: () => listMyNotifications(session, opts),
    enabled: Boolean(session),
  });
}

export function useUnreadNotificationCount() {
  const { session } = useSession();
  return useQuery({
    queryKey: ["notifications-unread", session?.userId],
    queryFn: () => getUnreadNotificationCount(session),
    enabled: Boolean(session),
  });
}

export function useMarkNotificationRead() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markNotificationRead(session, id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      void qc.invalidateQueries({ queryKey: ["notifications-unread"] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => markAllNotificationsRead(session),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["notifications"] });
      void qc.invalidateQueries({ queryKey: ["notifications-unread"] });
    },
  });
}
