import { apiClient } from "@/utils/api-client";
import { IBaseResponse } from "@/models/base";
import {
  IAdminNotification,
  IAdminNotificationPreferences,
  IAdminNotificationsPage,
  IAdminNotificationsQuery,
} from "@/models/adminNotification";

const BASE = "/admin-notifications";

/**
 * Responses use the standard envelope with `data` holding the payload; the
 * list is `data: { items, meta }`. Read directly rather than through
 * extractData, which would unwrap `items` and drop `meta`.
 */
export const adminNotificationsService = {
  async list(
    params?: IAdminNotificationsQuery,
  ): Promise<IAdminNotificationsPage> {
    const res = await apiClient.get<IBaseResponse<IAdminNotificationsPage>>(
      BASE,
      { params },
    );
    const data = res.data?.data;
    const items = Array.isArray(data?.items) ? data.items : [];
    return {
      items,
      meta: {
        total: data?.meta?.total ?? items.length,
        page: data?.meta?.page ?? params?.page ?? 1,
        limit: data?.meta?.limit ?? params?.limit ?? 20,
        totalPages: data?.meta?.totalPages ?? 1,
      },
    };
  },

  async getUnreadCount(): Promise<number> {
    const res = await apiClient.get<IBaseResponse<{ count: number }>>(
      `${BASE}/unread-count`,
    );
    return res.data?.data?.count ?? 0;
  },

  async markRead(id: string): Promise<IAdminNotification> {
    const res = await apiClient.patch<IBaseResponse<IAdminNotification>>(
      `${BASE}/${id}/read`,
    );
    return res.data.data;
  },

  async markAllRead(): Promise<number> {
    const res = await apiClient.patch<IBaseResponse<{ updated: number }>>(
      `${BASE}/read-all`,
    );
    return res.data?.data?.updated ?? 0;
  },

  async getPreferences(): Promise<IAdminNotificationPreferences> {
    const res = await apiClient.get<
      IBaseResponse<IAdminNotificationPreferences>
    >(`${BASE}/preferences`);
    return res.data.data;
  },

  async updatePreferences(
    payload: IAdminNotificationPreferences,
  ): Promise<IAdminNotificationPreferences> {
    const res = await apiClient.patch<
      IBaseResponse<IAdminNotificationPreferences>
    >(`${BASE}/preferences`, payload);
    return res.data.data;
  },
};
