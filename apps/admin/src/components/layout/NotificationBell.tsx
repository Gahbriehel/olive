"use client";

import React from "react";
import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import { Bell, BellOff } from "lucide-react";
import { cn } from "@/helpers/cn";

// TODO: replace with the in-app notifications query once the backend
// (GET /notifications, GET /notifications/unread-count) is available.
const unreadCount = 0;

export const NotificationBell: React.FC = () => {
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
          "z-50 w-80 rounded-xl border border-border bg-surface shadow-xl transition duration-100 ease-out [--anchor-gap:8px] focus:outline-none data-closed:scale-95 data-closed:opacity-0",
        )}
      >
        <div className="border-b border-border-subtle px-4 py-3">
          <p className="text-xs font-semibold text-fg">Notifications</p>
        </div>
        <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
          <BellOff className="h-6 w-6 text-fg-subtle" />
          <p className="text-xs text-fg-muted">You&apos;re all caught up</p>
        </div>
      </PopoverPanel>
    </Popover>
  );
};
