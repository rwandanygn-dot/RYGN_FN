import { apiRequest, withQuery, type PaginationMeta } from './client';

export type ContentType = 'NEWS' | 'EVENT';
export type ContentStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

/** Public author info (rygn_be ContentAuthor). */
export interface ContentAuthor {
  id: string;
  firstName: string;
  lastName: string;
}

/** A news item or event as returned by rygn_be (ContentResponse). Dates are ISO strings. */
export interface Content {
  id: string;
  slug: string;
  title: string;
  /** Markdown. */
  body: string | null;
  status: ContentStatus;
  publishedAt: string | null;
  type: ContentType;
  category: string | null;
  excerpt: string | null;
  eventStartAt: string | null;
  eventEndAt: string | null;
  location: string | null;
  /** Events only: where people register (a Register button). */
  registrationUrl: string | null;
  /** Cover image (image/webp), video (video/mp4) or document (application/pdf). */
  file: { url: string; mimeType: string } | null;
  createdBy: ContentAuthor | null;
  updatedBy: ContentAuthor | null;
  createdAt: string;
  updatedAt: string;
}

/** GET /contents query; mirrors rygn_be listContentsQuery (limit ≤ 100, search ≤ 100 chars). */
export interface ListContentsParams {
  page?: number;
  limit?: number;
  type?: ContentType;
  status?: ContentStatus;
  category?: string;
  search?: string;
  /** true: events that haven't ended; false: past events. */
  upcoming?: boolean;
  sortBy?: 'createdAt' | 'updatedAt' | 'publishedAt' | 'eventStartAt' | 'title';
  sortOrder?: 'asc' | 'desc';
}

export interface ContentList {
  items: Content[];
  meta: PaginationMeta;
}

/** Editable fields. `null` clears a field; event fields are ignored (cleared) for news. */
export interface ContentInput {
  title: string;
  slug?: string;
  type: ContentType;
  category: string | null;
  excerpt: string | null;
  body: string | null;
  /** ISO 8601 with offset. */
  eventStartAt: string | null;
  eventEndAt: string | null;
  location: string | null;
  registrationUrl: string | null;
}

/** A new file to upload, or `null` to remove the current one. Leave undefined to keep it. */
export type FileChange = File | null | undefined;

export interface ContentStats {
  totals: {
    all: number;
    byStatus: Record<ContentStatus, number>;
    byType: Record<ContentType, number>;
    withFile: number;
  };
  activity: { created: number; published: number };
}

export interface ContentCategory {
  name: string;
  count: number;
}

/** Limits enforced by rygn_be content.validator. */
export const CONTENT_LIMITS = { title: 200, category: 50, excerpt: 300, location: 200, registrationUrl: 500, body: 50_000 } as const;

/** File types rygn_be accepts (config/upload.ts). */
export const ACCEPTED_FILE_TYPES = 'image/jpeg,image/png,image/webp,image/gif,application/pdf,video/mp4';

const SEARCH_MAX = 100;

/**
 * JSON when no file changes (keeps `null` = clear). With a new file the request must be multipart,
 * where every field is a string: an empty string clears it on the backend.
 */
function toBody(input: Partial<ContentInput>, file: FileChange): unknown {
  if (file === undefined) return input;
  if (file === null) return { ...input, removeFile: true };

  const form = new FormData();
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) form.append(key, value ?? '');
  }
  form.append('file', file);
  return form;
}

/** Typed calls to rygn_be /contents. Reads are public (published only) unless the caller has content:read. */
export const contentsApi = {
  list: async ({ search, upcoming, ...params }: ListContentsParams): Promise<ContentList> => {
    const path = withQuery('/contents', {
      ...params,
      search: search?.trim().slice(0, SEARCH_MAX),
      upcoming: upcoming === undefined ? undefined : String(upcoming),
    });
    const res = await apiRequest<Content[]>(path);
    return { items: res.data, meta: res.meta! };
  },

  get: async (id: string) => (await apiRequest<{ content: Content }>(`/contents/${id}`)).data.content,

  categories: async (type?: ContentType) =>
    (await apiRequest<{ categories: ContentCategory[] }>(withQuery('/contents/categories', { type }))).data.categories,

  /** Needs content:read. */
  stats: async () => (await apiRequest<{ stats: ContentStats }>('/contents/stats')).data.stats,

  /** Starts as a draft. Needs content:create. */
  create: async (input: ContentInput, file?: File) =>
    (await apiRequest<{ content: Content }>('/contents', { method: 'POST', body: toBody(input, file) })).data.content,

  /** Changes the fields sent. Needs content:update. */
  update: async (id: string, input: Partial<ContentInput>, file?: FileChange) =>
    (await apiRequest<{ content: Content }>(`/contents/${id}`, { method: 'PATCH', body: toBody(input, file) })).data.content,

  /** Publish, unpublish (back to draft) or archive. Needs content:publish. */
  setStatus: async (id: string, status: ContentStatus) =>
    (await apiRequest<{ content: Content }>(`/contents/${id}/status`, { method: 'PATCH', body: { status } })).data.content,

  /** Soft delete; the file is removed from storage. Needs content:delete. */
  remove: async (id: string) => {
    await apiRequest<null>(`/contents/${id}`, { method: 'DELETE' });
  },
};
