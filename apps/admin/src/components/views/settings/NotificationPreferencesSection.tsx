import React from "react";
import { Switch } from "@headlessui/react";
import { Mail } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAdminNotificationPreferences } from "@/hooks/useAdminNotifications";
import { cn } from "@/helpers/cn";

/** The signed-in user's daily unread-digest email opt-out. */
export const NotificationPreferencesSection: React.FC = () => {
  const { preferences, isLoading, isError, updatePreferences, isUpdating } =
    useAdminNotificationPreferences();
  const enabled = preferences?.digestEmailEnabled ?? true;

  const handleChange = (value: boolean) => {
    updatePreferences({ digestEmailEnabled: value }).catch((err) =>
      console.error("Failed to update notification preferences:", err),
    );
  };

  return (
    <section className="pt-6 border-t border-border space-y-4 text-xs">
      <h3 className="font-semibold text-sm text-fg flex items-center gap-2">
        <Mail className="w-4 h-4 text-primary-text" />
        Email Notifications
      </h3>

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p id="digest-email-label" className="font-medium text-fg">
            Daily unread digest
          </p>
          <p id="digest-email-description" className="text-fg-muted">
            One email each evening when you have unread notifications. Turning
            this off doesn&apos;t affect the notification bell.
          </p>
          {isError && (
            <p className="text-danger">Couldn&apos;t load this preference.</p>
          )}
        </div>

        {isLoading ? (
          <Skeleton className="h-6 w-11 rounded-full" />
        ) : (
          <Switch
            checked={enabled}
            onChange={handleChange}
            disabled={isUpdating || isError}
            aria-labelledby="digest-email-label"
            aria-describedby="digest-email-description"
            className={cn(
              enabled ? "bg-success" : "bg-fg-subtle",
              "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-60",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                enabled ? "translate-x-5" : "translate-x-0",
                "pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition",
              )}
            />
          </Switch>
        )}
      </div>
    </section>
  );
};
