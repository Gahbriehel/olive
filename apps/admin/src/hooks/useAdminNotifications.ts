import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { adminNotificationsService } from "@/services/adminNotifications.service";
import { IAdminNotificationPreferences } from "@/models/adminNotification";

/**
 * In-app notifications for the signed-in admin (Topbar bell). Not to be
 * confused with `useNotifications`, which manages member push.
 */
const KEYS = {
  all: ["admin-notifications"] as const,
  unreadCount: ["admin-notifications", "unread-count"] as const,
  list: ["admin-notifications", "list"] as const,
  preferences: ["admin-notifications", "preferences"] as const,
};

const PAGE_SIZE = 20;
const POLL_MS = 60_000;

export function useAdminUnreadCount() {
  const query = useQuery({
    queryKey: KEYS.unreadCount,
    queryFn: adminNotificationsService.getUnreadCount,
    refetchInterval: POLL_MS,
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  });
  return { unreadCount: query.data ?? 0, isLoading: query.isLoading };
}

/** Paged list; mount only while the panel is open so it loads on demand. */
export function useAdminNotificationList() {
  const query = useInfiniteQuery({
    queryKey: KEYS.list,
    queryFn: ({ pageParam }) =>
      adminNotificationsService.list({ page: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined,
    staleTime: 0,
  });

  return {
    notifications: query.data?.pages.flatMap((p) => p.items) ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
  };
}

export function useAdminNotificationActions() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: KEYS.all });

  // No successMessage meta: these are silent, frequent actions.
  const markRead = useMutation({
    mutationFn: (id: string) => adminNotificationsService.markRead(id),
    onSuccess: invalidate,
  });

  const markAllRead = useMutation({
    mutationFn: () => adminNotificationsService.markAllRead(),
    onSuccess: invalidate,
  });

  return {
    markRead: markRead.mutateAsync,
    markAllRead: markAllRead.mutateAsync,
    isMarkingAllRead: markAllRead.isPending,
  };
}

export function useAdminNotificationPreferences() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: KEYS.preferences,
    queryFn: adminNotificationsService.getPreferences,
  });

  const update = useMutation({
    meta: { successMessage: "Notification preferences updated" },
    mutationFn: (payload: IAdminNotificationPreferences) =>
      adminNotificationsService.updatePreferences(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(KEYS.preferences, data);
    },
  });

  return {
    preferences: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    updatePreferences: update.mutateAsync,
    isUpdating: update.isPending,
  };
}
