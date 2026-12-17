// Base types & helpers
export interface IBaseResponse<T = unknown> {
  success: boolean;
  data: T;
  message?: string;
  timestamp?: string;
  statusCode?: number;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  };
}

export interface IQueryParams {
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
  status?: string;
  eventId?: string;
  teamId?: string;
  membershipStatus?: string;
  gender?: string;
  departmentId?: string;
  followUpStatus?: string;
  hasPendingCheckIn?: boolean;
  type?: string;
  category?: string;
  isPrivate?: boolean;
  requiresRegistration?: boolean;
  isFeatured?: boolean;
}

// Event types
export type EventCategory =
  | "GENERAL"
  | "CONFERENCE"
  | "VIGIL"
  | "COMMUNION"
  | "REVIVAL"
  | "WORSHIP"
  | "OUTREACH";

export type EventStatus = "DRAFT" | "PUBLISHED" | "COMPLETED" | "CANCELLED";
export type ApiEventStatus = EventStatus;

export interface AdminEvent {
  id: string;
  churchId: string;
  title: string;
  description?: string | null;
  category: EventCategory;
  location?: string | null;
  startDate: string; // ISO 8601
  endDate: string; // ISO 8601
  status: EventStatus;
  imageUrl?: string | null;
  googleCalendarSync: boolean;
  capacity?: number | null;
  requiresRegistration: boolean;
  highlights?: string[] | null;
  isFeatured: boolean;
  /** Offer the personalised attendee flier on the public event page. */
  attendeeFlierEnabled: boolean;
  registeredCount: number;
  checkedInCount: number;
  teams: number;
  games: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrUpdateEventPayload {
  title: string;
  description?: string;
  category: EventCategory;
  startDate: string;
  endDate: string;
  status?: EventStatus;
  location?: string;
  imageUrl?: string;
  googleCalendarSync?: boolean;
  requiresRegistration: boolean;
  capacity?: number | null;
  highlights?: string[];
  isFeatured?: boolean;
  /** Offer the personalised attendee flier on the public event page. */
  attendeeFlierEnabled?: boolean;
}

export interface IChurchEvent {
  id: string;
  churchId?: string;
  name: string;
  title?: string;
  category: EventCategory | string;
  startDate: string;
  endDate: string;
  location: string;
  capacity: number | null;
  registeredCount: number;
  checkedInCount: number;
  games?: number;
  teams?: number;
  status: EventStatus;
  registrationDeadline: string;
  teamAssignmentEnabled: boolean;
  description: string;
  imageUrl?: string | null;
  googleCalendarSync?: boolean;
  requiresRegistration: boolean;
  highlights?: string[] | null;
  isFeatured: boolean;
  /** Offer the personalised attendee flier on the public event page. */
  attendeeFlierEnabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type IEventResponse = AdminEvent;
export type IEventPayload = CreateOrUpdateEventPayload;
export type IUpdateEventPayload = Partial<CreateOrUpdateEventPayload>;

// Person types
export type MembershipStatus = "Member" | "Visitor" | "Worker" | "Leader" | "Pastor";
export type ApiGender = "MALE" | "FEMALE" | "OTHER";
export type ApiMembershipStatus = "VISITOR" | "MEMBER" | "WORKER" | "LEADER" | "PASTOR";
export type FollowUpStatus = "PENDING" | "IN_PROGRESS" | "CONVERTED" | "INACTIVE";

export interface IPersonDepartment {
  id: string;
  name: string;
  description?: string;
  role?: string;
  joinedAt?: string;
}

export interface IPersonResponse {
  id: string;
  churchId: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  gender?: ApiGender;
  membershipStatus: ApiMembershipStatus;
  dateOfBirth?: string;
  address?: string;
  createdAt?: string;
  updatedAt?: string;
  eventsRegisteredCount?: number;
  eventsAttendedCount?: number;
  department?: string;
  departments?: (IPersonDepartment | string)[];
  followUpStatus?: FollowUpStatus;
  followUpNotes?: string;
  lastFollowUpAt?: string;
  notes?: string;
  avatarUrl?: string;
  lastCheckInAt?: string | null;
  hasPendingCheckIn?: boolean;
  pastoralCheckIns?: IPastoralCheckIn[];
}

// Pastoral Check-in types
export type CheckInReason =
  | "ABSENTEEISM"
  | "ILLNESS"
  | "BEREAVEMENT"
  | "WORKER_WELFARE"
  | "DISCIPLESHIP"
  | "FAMILY_SUPPORT"
  | "GENERAL_CHECK_IN";

export type CheckInStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED";

export interface IPastoralCheckInUserSummary {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface IPastoralCheckIn {
  id: string;
  personId?: string;
  person?: {
    id: string;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    membershipStatus?: ApiMembershipStatus;
  };
  reason: CheckInReason;
  status: CheckInStatus;
  scheduledFor?: string | null;
  completedAt?: string | null;
  notes?: string;
  outcome?: string | null;
  assignedToId?: string | null;
  assignedTo?: IPastoralCheckInUserSummary | null;
  createdById?: string | null;
  createdBy?: IPastoralCheckInUserSummary | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ICreateCheckInPayload {
  personId: string;
  reason: CheckInReason;
  status: CheckInStatus;
  notes: string;
  outcome?: string;
  assignedToId?: string;
  scheduledFor?: string;
}

export interface IUpdateCheckInPayload {
  status?: CheckInStatus;
  outcome?: string;
  notes?: string;
  scheduledFor?: string;
  assignedToId?: string;
  completedAt?: string;
}

export interface ICheckInQueryParams {
  status?: CheckInStatus;
  assignedToId?: string;
  personId?: string;
  reason?: CheckInReason;
  page?: number;
  limit?: number;
}

// Department types
export interface IDepartmentMemberPerson {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  membershipStatus: ApiMembershipStatus;
}

export interface IDepartmentMember {
  id: string;
  role: string;
  joinedAt: string;
  person: IDepartmentMemberPerson;
}

export interface IDepartment {
  id: string;
  name: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  members?: IDepartmentMember[];
  _count?: {
    members: number;
  };
}

export interface ICreateDepartmentPayload {
  name: string;
  description?: string;
}

export interface IUpdateDepartmentPayload {
  name?: string;
  description?: string;
}

export interface IAssignDepartmentMemberPayload {
  personId: string;
  role?: string;
}

// Registration types
export type ApiRegistrationStatus =
  "PENDING" | "CONFIRMED" | "CHECKED_IN" | "CANCELLED";

export interface IRegistrationResponse {
  id: string;
  eventId: string;
  personId: string;
  teamId?: string;
  qrCode?: string;
  status: ApiRegistrationStatus;
  googleCalendarSync?: boolean;
  checkedInAt?: string;
  person?: IPersonResponse;
  createdAt?: string;
}

export interface IRegistrationPayload {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  gender?: string;
  dateOfBirth?: string;
  teamId?: string;
  googleCalendarSync?: boolean;
}

// Dashboard & Church Settings types
export interface IChurchSettings {
  id?: string;
  churchName: string;
  branchName?: string;
  campusName: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  websiteUrl?: string;
  branding?: {
    primaryColor: string;
    logoText: string;
    logoUrl?: string;
    heroHeadline?: string;
    heroSubtitle?: string;
  };
  emailConfig?: {
    fromName: string;
    fromEmail: string;
    sendConfirmationEmails: boolean;
    sendReminder24h: boolean;
  };
  preferences?: {
    autoAssignTeams: boolean;
    requireQrCheckin: boolean;
    allowSelfRegistration: boolean;
  };
}

// Leaderboard types
export interface ILeaderboardEntry {
  rank?: number;
  teamId: string;
  teamName: string;
  color?: string;
  colorHex?: string;
  totalScore?: number;
  totalPoints?: number;
  memberCount?: number;
  gamesPlayed?: number;
}

export interface ILeaderboardResponse {
  eventId: string;
  eventTitle?: string;
  leaderboard: ILeaderboardEntry[];
}

// Contact Submission types
export type ContactSubmissionType = "prayer" | "inquiry";

export const DEFAULT_PRAYER_CATEGORY = "General Prayer" as const;
export const DEFAULT_INQUIRY_CATEGORY = "General Question" as const;

export const PRAYER_CATEGORIES = [
  "Healing & Health",
  "Family & Marriage",
  "Financial Breakthrough",
  "Spiritual Growth",
  "General Prayer",
] as const;

export const INQUIRY_CATEGORIES = [
  "Directions",
  "Partnership & Giving",
  "Pastoral Counseling",
  "Baptism",
  "Child Dedication",
  "Media & Technical Support",
  "General Question",
] as const;

export const CONTACT_CATEGORIES = {
  prayer: PRAYER_CATEGORIES,
  inquiry: INQUIRY_CATEGORIES,
} as const;

export type PrayerCategory = (typeof PRAYER_CATEGORIES)[number];
export type InquiryCategory = (typeof INQUIRY_CATEGORIES)[number];

export interface ICreateContactSubmissionPayload {
  type: ContactSubmissionType;
  name: string;
  email: string;
  phone?: string;
  category: PrayerCategory | InquiryCategory;
  message: string;
  isPrivate?: boolean;
}

export interface IContactSubmissionResponse {
  id: string;
  churchId: string;
  type: ContactSubmissionType;
  name: string;
  email: string;
  phone: string | null;
  category: string;
  message: string;
  isPrivate: boolean;
  createdAt: string;
}

// Email Logs types
export type EmailDeliveryStatus = "DELIVERED" | "BOUNCED" | "COMPLAINED";

export interface EmailLogRecipient {
  email: string | null;
  name: string | null;
}

export interface EmailLogSender {
  id: string;
  name: string;
  email: string;
}

export interface EmailLogContent {
  subject: string | null;
  heading: string | null;
  bodyTextSnippet: string | null;
}

export interface EmailLogContext {
  personId?: string | null;
  userId?: string | null;
  registrationId?: string | null;
}

export interface EmailLogBounce {
  bounceType: string;
  bounceSubType?: string | null;
  resolved: boolean;
  remediatedAt?: string | null;
}

export interface EmailLogItem {
  id: string;
  resendEmailId: string;
  emailType: string;
  deliveryStatus: EmailDeliveryStatus;
  createdAt: string; // ISO 8601
  recipient: EmailLogRecipient;
  sentBy: EmailLogSender | null; // null if automated / system triggered
  content: EmailLogContent;
  context: EmailLogContext;
  bounce?: EmailLogBounce | null;
}

export interface EmailLogQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  emailType?: string;
  deliveryStatus?: string;
  sentByUserId?: string;
  startDate?: string;
  endDate?: string;
}

export interface EmailLogResponse {
  success: boolean;
  message: string;
  data: {
    items: EmailLogItem[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
}

// ── Giving accounts ────────────────────────────────────────────────────────

export type GivingCurrency = "NGN" | "USD" | "GBP" | "EUR";

export type GivingPurpose =
  | "TITHE"
  | "OFFERING"
  | "BUILDING"
  | "MISSIONS"
  | "SEED"
  | "SPECIAL";

export const GIVING_CURRENCIES: GivingCurrency[] = ["NGN", "USD", "GBP", "EUR"];

export const GIVING_PURPOSES: Array<{ id: GivingPurpose; label: string }> = [
  { id: "TITHE", label: "Tithe" },
  { id: "OFFERING", label: "Offering" },
  { id: "BUILDING", label: "Building" },
  { id: "MISSIONS", label: "Missions" },
  { id: "SEED", label: "Seed" },
  { id: "SPECIAL", label: "Special" },
];

export interface GivingAccount {
  id: string;
  /** What the money is for, e.g. "Tithe" or "Building project". */
  label: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  currency: GivingCurrency;
  note: string | null;
  /** What this account can receive; one account may serve several purposes. */
  purposes: GivingPurpose[];
  sortOrder: number;
  /** Present on the admin listing; public responses contain active accounts only. */
  isActive?: boolean;
}
