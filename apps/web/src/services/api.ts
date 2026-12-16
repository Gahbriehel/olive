import axios from "axios";
import { customToast } from "../helpers/customToast";
import {
  IChurchSettings,
  IEventResponse,
  IRegistrationPayload,
  IRegistrationResponse,
  IBaseResponse,
  ILeaderboardEntry,
  ILeaderboardResponse,
  ICreateContactSubmissionPayload,
  IContactSubmissionResponse,
  GivingAccount,
} from "@olive/types";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";

export const webApiClient = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

function extractServerMessage(resData: unknown, defaultMsg: string): string {
  if (!resData || typeof resData !== "object") return defaultMsg;
  const dataObj = resData as Record<string, unknown>;

  if (typeof dataObj.message === "string" && dataObj.message.trim()) {
    return dataObj.message.trim();
  }

  if (
    dataObj.data &&
    typeof dataObj.data === "object" &&
    dataObj.data !== null
  ) {
    const innerData = dataObj.data as Record<string, unknown>;
    if (typeof innerData.message === "string" && innerData.message.trim()) {
      return innerData.message.trim();
    }

    if (
      innerData.data &&
      typeof innerData.data === "object" &&
      innerData.data !== null
    ) {
      const deepInnerData = innerData.data as Record<string, unknown>;
      if (
        typeof deepInnerData.message === "string" &&
        deepInnerData.message.trim()
      ) {
        return deepInnerData.message.trim();
      }
    }
  }

  return defaultMsg;
}

function extractErrorMessage(
  error: unknown,
  defaultMsg = "Request failed",
): string {
  if (!error || typeof error !== "object") return defaultMsg;
  const errObj = error as {
    message?: string;
    response?: { data?: unknown; status?: number };
  };
  const resData = errObj.response?.data;
  const status = errObj.response?.status;

  if (resData && typeof resData === "object") {
    const dataObj = resData as Record<string, unknown>;

    if (Array.isArray(dataObj.message) && dataObj.message.length > 0) {
      const validMsgs = dataObj.message.filter(
        (m): m is string => typeof m === "string" && m.trim().length > 0,
      );
      if (validMsgs.length > 0) return validMsgs.join(", ");
    }

    if (
      dataObj.data &&
      typeof dataObj.data === "object" &&
      dataObj.data !== null
    ) {
      const innerData = dataObj.data as Record<string, unknown>;
      if (Array.isArray(innerData.message) && innerData.message.length > 0) {
        const validMsgs = innerData.message.filter(
          (m): m is string => typeof m === "string" && m.trim().length > 0,
        );
        if (validMsgs.length > 0) return validMsgs.join(", ");
      }
      if (typeof innerData.message === "string" && innerData.message.trim()) {
        const msg = innerData.message.trim();
        if (!/^Request failed with status code/i.test(msg)) {
          return msg;
        }
      }
    }

    if (typeof dataObj.message === "string" && dataObj.message.trim()) {
      const msg = dataObj.message.trim();
      if (!/^Request failed with status code/i.test(msg)) {
        return msg;
      }
    }

    if (typeof dataObj.error === "string" && dataObj.error.trim()) {
      const errStr = dataObj.error.trim();
      if (!/^Request failed with status code/i.test(errStr)) {
        return errStr;
      }
    }

    if (
      dataObj.error &&
      typeof dataObj.error === "object" &&
      dataObj.error !== null
    ) {
      const errProp = dataObj.error as Record<string, unknown>;
      if (typeof errProp.message === "string" && errProp.message.trim()) {
        const msg = errProp.message.trim();
        if (!/^Request failed with status code/i.test(msg)) {
          return msg;
        }
      }
    }
  }

  const rawMsg =
    typeof errObj.message === "string" ? errObj.message.trim() : "";
  const isStatusMessage = /^Request failed with status code/i.test(rawMsg);

  if (status === 401 || (isStatusMessage && rawMsg.includes("401"))) {
    return "Session expired or unauthorized. Please try signing in.";
  }
  if (status === 403 || (isStatusMessage && rawMsg.includes("403"))) {
    return "Access restricted. You do not have permission for this operation.";
  }
  if (status === 404 || (isStatusMessage && rawMsg.includes("404"))) {
    return "The requested resource could not be found.";
  }
  if (status === 409 || (isStatusMessage && rawMsg.includes("409"))) {
    return "Conflict occurred. The item or registration already exists.";
  }
  if (status === 422 || (isStatusMessage && rawMsg.includes("422"))) {
    return "Validation error. Please check your submission details.";
  }
  if (
    (status && status >= 500) ||
    (isStatusMessage && /50[0-9]/.test(rawMsg))
  ) {
    return "Internal server error. Please try again later.";
  }

  if (rawMsg && !isStatusMessage) {
    return rawMsg;
  }

  return defaultMsg;
}

webApiClient.interceptors.response.use(
  (response) => {
    const method = response.config.method?.toUpperCase();
    if (method && ["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      const serverMessage = extractServerMessage(
        response.data,
        "Operation completed successfully",
      );
      customToast.success(serverMessage);
    }
    return response;
  },
  (error) => {
    const errorMessage = extractErrorMessage(error, "Request failed");
    customToast.error(errorMessage);
    return Promise.reject(error);
  },
);

// Upcoming and ongoing events (not yet ended) first, soonest first;
// then past events, most recent first.
function sortEventsUpcomingFirst(events: IEventResponse[]): IEventResponse[] {
  const now = Date.now();
  const start = (e: IEventResponse) => new Date(e.startDate).getTime();
  const end = (e: IEventResponse) =>
    new Date(e.endDate || e.startDate).getTime();
  const upcoming = events
    .filter((e) => end(e) >= now)
    .sort((a, b) => start(a) - start(b));
  const past = events
    .filter((e) => end(e) < now)
    .sort((a, b) => start(b) - start(a));
  return [...upcoming, ...past];
}

export const webService = {
  // Fetch Church Public Settings
  async getSettings(): Promise<IChurchSettings> {
    try {
      const res = await webApiClient.get<IBaseResponse<unknown>>("/settings");
      const data =
        (res.data?.data as Record<string, unknown>) || res.data || {};

      return {
        churchName: (data.name as string) || (data.churchName as string) || "",
        branchName: (data.branchName as string) || "",
        campusName: (data.campusName as string) || "",
        address: (data.address as string) || "",
        phone: (data.phone as string) || "",
        email: (data.email as string) || "",
        website: (data.websiteUrl as string) || (data.website as string) || "",
        branding: {
          primaryColor:
            (data.branding as Record<string, string>)?.primaryColor || "",
          logoText: (data.branding as Record<string, string>)?.logoText || "",
          heroHeadline:
            (data.branding as Record<string, string>)?.heroHeadline || "",
          heroSubtitle:
            (data.branding as Record<string, string>)?.heroSubtitle || "",
        },
      };
    } catch {
      return {
        churchName: "",
        campusName: "",
        address: "",
        phone: "",
        email: "",
        website: "",
        branding: {
          primaryColor: "",
          logoText: "",
          heroHeadline: "",
          heroSubtitle: "",
        },
      };
    }
  },

  // Fetch Published Events
  async getPublishedEvents(params?: {
    category?: string;
    search?: string;
    isFeatured?: boolean;
    limit?: number;
  }): Promise<IEventResponse[]> {
    try {
      const res = await webApiClient.get<IBaseResponse<unknown>>("/events", {
        params: { status: "PUBLISHED", ...params },
      });
      const data = res.data?.data;
      if (Array.isArray(data)) {
        return data as IEventResponse[];
      }
      if (
        data &&
        typeof data === "object" &&
        "items" in data &&
        Array.isArray((data as { items: unknown[] }).items)
      ) {
        return (data as { items: IEventResponse[] }).items;
      }
      if (
        data &&
        typeof data === "object" &&
        "events" in data &&
        Array.isArray((data as { events: unknown[] }).events)
      ) {
        return (data as { events: IEventResponse[] }).events;
      }
      return [];
    } catch {
      return [];
    }
  },

  // Fetch every published event (paging past the API's 100-per-page cap),
  // ordered for display: upcoming/ongoing first (soonest first), then past
  // events (most recent first).
  async getAllPublishedEvents(): Promise<IEventResponse[]> {
    const PAGE_SIZE = 100; // backend max
    const all: IEventResponse[] = [];
    try {
      for (let page = 1; ; page++) {
        const res = await webApiClient.get<IBaseResponse<unknown>>("/events", {
          params: { status: "PUBLISHED", page, limit: PAGE_SIZE },
        });
        const data = res.data?.data as
          | { items?: IEventResponse[]; meta?: { totalPages?: number } }
          | IEventResponse[]
          | undefined;
        const items = Array.isArray(data) ? data : (data?.items ?? []);
        all.push(...items);
        const totalPages = Array.isArray(data)
          ? 1
          : (data?.meta?.totalPages ?? 1);
        if (items.length < PAGE_SIZE || page >= totalPages) break;
      }
    } catch {
      if (all.length === 0) return [];
    }
    return sortEventsUpcomingFirst(all);
  },

  // Fetch Featured Hero Event
  async getFeaturedEvent(): Promise<IEventResponse | null> {
    try {
      const events = await this.getPublishedEvents({
        isFeatured: true,
        limit: 1,
      });
      return events[0] ?? null;
    } catch {
      return null;
    }
  },

  // Fetch Event Details by ID
  async getEventById(id: string): Promise<IEventResponse | null> {
    try {
      const res = await webApiClient.get<
        IBaseResponse<IEventResponse> | IEventResponse
      >(`/events/${id}`);
      const data = res.data;
      if ("data" in data && data.data) {
        return data.data;
      }
      return data as IEventResponse;
    } catch {
      return null;
    }
  },

  // Submit Event Registration
  async registerForEvent(
    eventId: string,
    payload: IRegistrationPayload,
  ): Promise<IRegistrationResponse> {
    const res = await webApiClient.post<
      IBaseResponse<IRegistrationResponse> | IRegistrationResponse
    >(`/events/${eventId}/register`, payload);
    const data = res.data;
    if ("data" in data && data.data) {
      return data.data;
    }
    return data as IRegistrationResponse;
  },

  // Fetch Event Leaderboard
  async getLeaderboard(eventId: string): Promise<ILeaderboardResponse> {
    try {
      const res = await webApiClient.get<unknown>(`/leaderboard/${eventId}`);
      const rawData = res.data as Record<string, unknown> | null;
      let dataObj = rawData;

      if (
        rawData &&
        typeof rawData === "object" &&
        "data" in rawData &&
        rawData.data
      ) {
        dataObj = rawData.data as Record<string, unknown>;
      }

      if (dataObj && typeof dataObj === "object") {
        const eventTitle =
          typeof dataObj.eventTitle === "string"
            ? dataObj.eventTitle
            : undefined;
        const respEventId =
          typeof dataObj.eventId === "string" ? dataObj.eventId : eventId;

        if ("leaderboard" in dataObj && Array.isArray(dataObj.leaderboard)) {
          return {
            eventId: respEventId,
            eventTitle,
            leaderboard: dataObj.leaderboard as ILeaderboardEntry[],
          };
        }
      }

      if (Array.isArray(rawData)) {
        return {
          eventId,
          leaderboard: rawData as ILeaderboardEntry[],
        };
      }

      return { eventId, leaderboard: [] };
    } catch {
      return { eventId, leaderboard: [] };
    }
  },

  // Fetch public giving accounts. Dove returns active accounts only, already sorted.
  // Errors are rethrown (not turned into []) so the page can tell
  // "couldn't load" apart from "nothing set up yet".
  async getGivingAccounts(): Promise<GivingAccount[]> {
    const res = await webApiClient.get<unknown>("/giving-accounts");
    const raw = res.data as Record<string, unknown> | unknown[] | null;
    const list = Array.isArray(raw)
      ? raw
      : raw && Array.isArray(raw.data)
        ? raw.data
        : [];
    return (list as GivingAccount[])
      .filter((a) => a.isActive !== false)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  // Submit Contact Form (prayer requests / inquiry)
  async submitContactForm(
    payload: ICreateContactSubmissionPayload,
  ): Promise<IContactSubmissionResponse> {
    const res = await webApiClient.post<
      IBaseResponse<IContactSubmissionResponse> | IContactSubmissionResponse
    >("/contact", payload);
    const data = res.data;
    if ("data" in data && data.data) {
      return data.data;
    }
    return data as IContactSubmissionResponse;
  },
};
