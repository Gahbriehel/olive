import { apiClient } from "@/utils/api-client";
import { extractArray, extractData } from "@/models/base";
import {
  SocialLink,
  SocialLinkPayload,
  SocialLinkUpdatePayload,
} from "@/models/social-link";

export const socialLinksService = {
  async list(): Promise<SocialLink[]> {
    const res = await apiClient.get("/social-links");
    return extractArray<SocialLink>(res.data);
  },

  async create(payload: SocialLinkPayload) {
    const res = await apiClient.post("/social-links", payload);
    return extractData<SocialLink>(res.data);
  },

  async update(id: string, payload: SocialLinkUpdatePayload) {
    const res = await apiClient.patch(`/social-links/${id}`, payload);
    return extractData<SocialLink>(res.data);
  },

  async remove(id: string) {
    await apiClient.delete(`/social-links/${id}`);
  },
};
