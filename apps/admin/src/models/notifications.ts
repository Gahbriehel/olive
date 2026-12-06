export type PushTopic =
  "night-prayer" | "confessions" | "scriptures" | "encouragement";

export const PUSH_TOPICS: PushTopic[] = [
  "night-prayer",
  "confessions",
  "scriptures",
  "encouragement",
];

export interface PushLogEntry {
  id: string;
  key: string;
  topic: PushTopic | string;
  title: string;
  body: string;
  url: string;
  recipients: number;
  delivered: number;
  failed: number;
  createdAt: string;
}

export interface PushOverview {
  subscribers: {
    total: number;
    byTopic: Partial<Record<PushTopic, number>>;
  };
  logs: PushLogEntry[];
}

export interface Encouragement {
  id: string;
  text: string;
  reference?: string | null;
  isActive: boolean;
  lastSentAt?: string | null;
}

export interface EncouragementPayload {
  text: string;
  reference?: string;
  isActive: boolean;
}

export interface EncouragementSlot {
  /** 0 = Sun .. 6 = Sat */
  day: number;
  /** Fixed slot: exact "HH:mm" in Africa/Lagos. Absent on random slots. */
  time?: string;
  /** Random slot: window start "HH:mm". A send time inside [from, to] is picked each day. */
  from?: string;
  /** Random slot: window end "HH:mm", later than `from`. */
  to?: string;
}

export const isRandomSlot = (s: EncouragementSlot): boolean => !s.time;

export interface NotificationSettings {
  /** "HH:mm" */
  scriptureSendTime: string;
  encouragementSlots: EncouragementSlot[];
}

export const MAX_ENCOURAGEMENT_SLOTS = 14;
