export const SOCIAL_PLATFORMS = [
  "instagram",
  "youtube",
  "facebook",
  "tiktok",
  "whatsapp",
  "x",
] as const;

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export const SOCIAL_PLATFORM_LABELS: Record<SocialPlatform, string> = {
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
  x: "X",
};

export interface SocialLink {
  id: string;
  platform: SocialPlatform;
  url: string;
  handle: string | null;
}

export interface SocialLinkPayload {
  platform: SocialPlatform;
  url: string;
  handle?: string;
  /** Push members an announcement for this new link. Create only. */
  notify?: boolean;
}

export type SocialLinkUpdatePayload = Pick<SocialLinkPayload, "url" | "handle">;
