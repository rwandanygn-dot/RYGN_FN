import { apiRequest, withQuery, type PaginationMeta } from './client';
import type { ContentAuthor, ContentStatus, ContentType } from './contents';

export type AnnouncementLinkType = 'CONTENT' | 'NEWS_PAGE' | 'URL';
export type AnnouncementVariant = 'NAVY' | 'GREEN';
/** Computed by rygn_be from the on/off switch and the dates. */
export type AnnouncementStatus = 'LIVE' | 'SCHEDULED' | 'EXPIRED' | 'OFF';

/** The post an announcement links to (rygn_be AnnouncementContent). */
export interface AnnouncementContent {
  id: string;
  slug: string;
  title: string;
  status: ContentStatus;
  type: ContentType;
  excerpt: string | null;
  eventStartAt: string | null;
  eventEndAt: string | null;
  location: string | null;
  registrationUrl: string | null;
  imageUrl: string | null;
}

/** Dashboard view of an announcement (rygn_be AnnouncementResponse). Dates are ISO strings. */
export interface Announcement {
  id: string;
  title: string | null;
  message: string | null;
  ctaLabel: string;
  linkType: AnnouncementLinkType;
  variant: AnnouncementVariant;
  contentId: string | null;
  url: string | null;
  isActive: boolean;
  startsAt: string;
  endsAt: string | null;
  status: AnnouncementStatus;
  /** Why a live announcement isn't on the homepage, if it isn't. */
  warning: string | null;
  content: AnnouncementContent | null;
  createdBy: ContentAuthor | null;
  updatedBy: ContentAuthor | null;
  createdAt: string;
  updatedAt: string;
}

/** The homepage card, ready to display (GET /announcements/active). */
export interface PublicAnnouncement {
  /** Changes when the card is edited: a visitor who closed it sees the new version. */
  key: string;
  /** NEXT_EVENT: shown automatically because no announcement is live. */
  source: 'ANNOUNCEMENT' | 'NEXT_EVENT';
  title: string;
  message: string | null;
  ctaLabel: string;
  /** A page of the website (/news/…) or a full URL. */
  href: string;
  variant: AnnouncementVariant;
  imageUrl: string | null;
  event: { startAt: string; endAt: string | null; location: string | null } | null;
  /** The linked event's registration link: a Register button next to the card's own button. */
  registerUrl: string | null;
  /** When the card must disappear. */
  endsAt: string | null;
}

/** Editable fields. `null` clears a field. */
export interface AnnouncementInput {
  title: string | null;
  message: string | null;
  ctaLabel: string;
  linkType: AnnouncementLinkType;
  contentId: string | null;
  url: string | null;
  variant: AnnouncementVariant;
  /** Needs content:publish to change. */
  isActive?: boolean;
  /** ISO 8601 with offset; omitted on create = now. */
  startsAt?: string;
  endsAt: string | null;
}

export interface AnnouncementList {
  items: Announcement[];
  meta: PaginationMeta;
}

/** Limits enforced by rygn_be announcement.validator. */
export const ANNOUNCEMENT_LIMITS = { title: 80, message: 200, ctaLabel: 30, url: 500 } as const;
export const DEFAULT_CTA_LABEL = 'View details';

/** Typed calls to rygn_be /announcements. Everything but `active` needs content permissions. */
export const announcementsApi = {
  /** Public: what the homepage shows right now. */
  active: async () =>
    (await apiRequest<{ announcement: PublicAnnouncement | null }>('/announcements/active', { auth: false })).data.announcement,

  list: async (params: { page?: number; limit?: number; status?: AnnouncementStatus }): Promise<AnnouncementList> => {
    const res = await apiRequest<Announcement[]>(withQuery('/announcements', params));
    return { items: res.data, meta: res.meta! };
  },

  get: async (id: string) => (await apiRequest<{ announcement: Announcement }>(`/announcements/${id}`)).data.announcement,

  create: async (input: AnnouncementInput) =>
    (await apiRequest<{ announcement: Announcement }>('/announcements', { method: 'POST', body: input })).data.announcement,

  update: async (id: string, input: Partial<AnnouncementInput>) =>
    (await apiRequest<{ announcement: Announcement }>(`/announcements/${id}`, { method: 'PATCH', body: input })).data
      .announcement,

  remove: async (id: string) => {
    await apiRequest<null>(`/announcements/${id}`, { method: 'DELETE' });
  },
};
