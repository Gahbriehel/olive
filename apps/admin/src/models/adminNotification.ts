/**
 * In-app notifications for the signed-in admin user (Topbar bell).
 * Distinct from `models/notifications.ts`, which covers member push.
 */

/** Open set: render unknown types with title/body and no deep link. */
export type AdminNotificationType = "CHECK_IN_ASSIGNED" | (string & {});

export type AdminNotificationEntityType = "CHECK_IN" | (string & {});

export interface IAdminNotificationActor {
  id: string;
  firstName: string;
  lastName: string;
}

export interface IAdminNotification {
  id: string;
  type: AdminNotificationType;
  title: string;
  body: string | null;
  entityType: AdminNotificationEntityType | null;
  entityId: string | null;
  personId: string | null;
  readAt: string | null;
  createdAt: string;
  /** Null for system notifications or when the actor was deleted. */
  actor: IAdminNotificationActor | null;
}

export interface IAdminNotificationsMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface IAdminNotificationsPage {
  items: IAdminNotification[];
  meta: IAdminNotificationsMeta;
}

export interface IAdminNotificationsQuery {
  page?: number;
  /** 1–50; the API rejects higher values. */
  limit?: number;
  unreadOnly?: boolean;
}

export interface IAdminNotificationPreferences {
  digestEmailEnabled: boolean;
}

/** Where clicking a notification should go, or null for no link. */
export function getAdminNotificationHref(n: IAdminNotification): string | null {
  if (n.type === "CHECK_IN_ASSIGNED" && n.personId) {
    return `/people?person=${encodeURIComponent(n.personId)}`;
  }
  return null;
}
