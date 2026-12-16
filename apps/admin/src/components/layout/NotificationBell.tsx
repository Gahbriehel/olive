"use client";

import React from "react";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import { Bell, BellOff, CheckCheck } from "lucide-react";
import { cn } from "@/helpers/cn";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  useAdminNotificationActions,
  useAdminNotificationList,
  useAdminUnreadCount,
} from "@/hooks/useAdminNotifications";
import {
  getAdminNotificationHref,
  IAdminNotification,
} from "@/models/adminNotification";

dayjs.extend(relativeTime);

export const NotificationBell: React.FC = () => {
  const { unreadCount } = useAdminUnreadCount();
  const badge = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <Popover className="relative">
      <PopoverButton
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        title="Notifications"
        className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-fg-secondary transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-2xs font-semibold leading-none text-white">
            {badge}
          </span>
        )}
      </PopoverButton>

      <PopoverPanel
        anchor="bottom end"
        transition
        className={cn(
          "z-50 flex max-h-[min(32rem,80vh)] w-96 max-w-[calc(100vw-1rem)] flex-col rounded-xl border border-border bg-surface shadow-xl transition duration-100 ease-out [--anchor-gap:8px] focus:outline-none data-closed:scale-95 data-closed:opacity-0",
        )}
      >
        {({ close }) => (
          <NotificationPanel unreadCount={unreadCount} onClose={close} />
        )}
      </PopoverPanel>
    </Popover>
  );
};

/** Mounted only while the panel is open, so the list loads on demand. */
const NotificationPanel: React.FC<{
  unreadCount: number;
  onClose: () => void;
}> = ({ unreadCount, onClose }) => {
  const router = useRouter();
  const {
    notifications,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useAdminNotificationList();
  const { markRead, markAllRead, isMarkingAllRead } =
    useAdminNotificationActions();

  const handleClick = (n: IAdminNotification) => {
    if (!n.readAt) {
      markRead(n.id).catch((err) =>
        console.error("Failed to mark notification read:", err),
      );
    }
    const href = getAdminNotificationHref(n);
    if (href) {
      onClose();
      router.push(href);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-4 py-3">
        <p className="text-xs font-semibold text-fg">Notifications</p>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() =>
              markAllRead().catch((err) =>
                console.error("Failed to mark all read:", err),
              )
            }
            disabled={isMarkingAllRead}
            className="flex cursor-pointer items-center gap-1 rounded text-2xs font-medium text-primary-text hover:underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all as read
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
            <p className="text-xs text-fg-muted">
              Couldn&apos;t load notifications
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="cursor-pointer text-2xs font-medium text-primary-text hover:underline"
            >
              Try again
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
            <BellOff className="h-6 w-6 text-fg-subtle" />
            <p className="text-xs text-fg-muted">You&apos;re all caught up</p>
          </div>
        ) : (
          <ul className="divide-y divide-border-subtle">
            {notifications.map((n) => (
              <li key={n.id}>
                <NotificationItem notification={n} onClick={handleClick} />
              </li>
            ))}
          </ul>
        )}

        {hasNextPage && (
          <div className="border-t border-border-subtle p-2 text-center">
            <button
              type="button"
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="cursor-pointer text-2xs font-medium text-primary-text hover:underline disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isFetchingNextPage ? "Loading..." : "Load more"}
            </button>
          </div>
        )}
      </div>
    </>
  );
};

const NotificationItem: React.FC<{
  notification: IAdminNotification;
  onClick: (n: IAdminNotification) => void;
}> = ({ notification: n, onClick }) => {
  const unread = !n.readAt;
  const linked = getAdminNotificationHref(n) !== null;
  const interactive = unread || linked;

  return (
    <button
      type="button"
      onClick={() => onClick(n)}
      disabled={!interactive}
      className={cn(
        "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors",
        interactive ? "cursor-pointer hover:bg-muted" : "cursor-default",
        unread && "bg-primary/5",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "mt-1.5 h-2 w-2 shrink-0 rounded-full",
          unread ? "bg-primary" : "bg-transparent",
        )}
      />
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "block text-xs text-fg",
            unread ? "font-semibold" : "font-medium",
          )}
        >
          {n.title}
          {unread && <span className="sr-only"> (unread)</span>}
        </span>
        {n.body && (
          <span className="mt-0.5 block text-2xs text-fg-muted">{n.body}</span>
        )}
        <time
          dateTime={n.createdAt}
          title={dayjs(n.createdAt).format("MMM D, YYYY h:mm A")}
          className="mt-1 block text-2xs text-fg-subtle"
        >
          {dayjs(n.createdAt).fromNow()}
        </time>
      </span>
    </button>
  );
};
