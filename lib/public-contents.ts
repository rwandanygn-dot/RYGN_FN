import { API_URL } from '@/lib/api/client'
import type { PublicAnnouncement } from '@/lib/api/announcements'
import type { Content, ContentType } from '@/lib/api/contents'

/**
 * Published news and events for the public pages, fetched on the server.
 * Pages are cached and refreshed in the background every REVALIDATE_SECONDS, so new posts appear
 * within a minute without a redeploy.
 *
 * Failures: at runtime an error is thrown, so Next keeps serving the last good page. During a build
 * (e.g. the API is asleep) lists come back empty instead of failing the deploy; the first refresh
 * after the API is back fills them in.
 */
export const REVALIDATE_SECONDS = 60

const isBuilding = () => process.env.NEXT_PHASE === 'phase-production-build'

async function get<T>(path: string): Promise<T | null> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { Accept: 'application/json' },
    next: { revalidate: REVALIDATE_SECONDS, tags: ['contents'] },
  })
  // 400: a malformed slug in the URL, which can't match anything either.
  if (res.status === 404 || res.status === 400) return null
  if (!res.ok) throw new Error(`GET ${path} failed (${res.status})`)
  return ((await res.json()) as { data: T }).data
}

/** Runs a read; during a build, a failure gives `fallback` instead of breaking the build. */
async function safely<T>(read: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await read()
  } catch (error) {
    if (!isBuilding()) throw error
    console.warn('[contents] API unreachable during build, rendering without content:', (error as Error).message)
    return fallback
  }
}

/** Published content, newest first (the API only returns published items to anonymous callers). */
export function getPublishedContents({ limit = 100, type }: { limit?: number; type?: ContentType } = {}) {
  const query = new URLSearchParams({ limit: String(limit), sortBy: 'publishedAt', sortOrder: 'desc' })
  if (type) query.set('type', type)
  return safely(async () => (await get<Content[]>(`/contents?${query}`)) ?? [], [])
}

/** Published events that haven't ended, soonest first. */
export function getUpcomingEvents(limit = 3) {
  const query = new URLSearchParams({ limit: String(limit), upcoming: 'true', sortBy: 'eventStartAt', sortOrder: 'asc' })
  return safely(async () => (await get<Content[]>(`/contents?${query}`)) ?? [], [])
}

/** One published item, or null when there's none with this slug. */
export async function getContentBySlug(slug: string): Promise<Content | null> {
  const data = await safely(() => get<{ content: Content }>(`/contents/slug/${encodeURIComponent(slug)}`), null)
  return data?.content ?? null
}

/**
 * The homepage announcement card, or null when there's none. The card is optional, so a failure
 * hides it instead of breaking the homepage.
 */
export async function getActiveAnnouncement(): Promise<PublicAnnouncement | null> {
  try {
    return (await get<{ announcement: PublicAnnouncement | null }>('/announcements/active'))?.announcement ?? null
  } catch (error) {
    console.error('[announcements] could not load the homepage card:', (error as Error).message)
    return null
  }
}
