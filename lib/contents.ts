import type { Content, ContentStatus, ContentType } from '@/lib/api/contents'

/**
 * Display helpers for news and events, shared by the public site and the dashboard.
 * Every date is shown in Rwanda's time (UTC+2 all year, no daylight saving), whoever is viewing.
 */
export const TIME_ZONE = 'Africa/Kigali'
const KIGALI_OFFSET = '+02:00'

export const CONTENT_TYPES: readonly ContentType[] = ['NEWS', 'EVENT']
export const CONTENT_STATUSES: readonly ContentStatus[] = ['DRAFT', 'PUBLISHED', 'ARCHIVED']

export const TYPE_LABELS: Record<ContentType, string> = { NEWS: 'News', EVENT: 'Event' }
/** Labels match STATUS_TONE in components/brand/badge, so badges get the right colour. */
export const CONTENT_STATUS_LABELS: Record<ContentStatus, string> = { DRAFT: 'Draft', PUBLISHED: 'Published', ARCHIVED: 'Archived' }

/** Shown when a story has no image. */
export const FALLBACK_IMAGE = '/images/hero.png'

const parts = (iso: string) => {
  const map = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  )
  return { day: map.day, month: map.month, year: map.year, time: `${map.hour}:${map.minute}` }
}

/** "16 November 2025". */
export function formatLongDate(iso: string): string {
  const { day, month, year } = parts(iso)
  return `${day} ${month} ${year}`
}

/** "16 Nov 2025" (tables). */
export function formatShortDate(iso: string | null, fallback = '—'): string {
  if (!iso) return fallback
  return new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso))
}

/**
 * Event dates, shortest readable form:
 * "16 November 2025", "12 November 2026, 09:00–17:00", "11–28 February 2026", "30 November – 2 December 2026".
 * Times are shown only when the start isn't midnight (an all-day event).
 */
export function formatEventDates(startIso: string, endIso?: string | null): string {
  const start = parts(startIso)
  const withTime = start.time !== '00:00'
  if (!endIso) return withTime ? `${formatLongDate(startIso)}, ${start.time}` : formatLongDate(startIso)

  const end = parts(endIso)
  const sameDay = start.day === end.day && start.month === end.month && start.year === end.year
  if (sameDay) return withTime ? `${formatLongDate(startIso)}, ${start.time}–${end.time}` : formatLongDate(startIso)
  if (start.month === end.month && start.year === end.year) return `${start.day}–${end.day} ${end.month} ${end.year}`
  if (start.year === end.year) return `${start.day} ${start.month} – ${end.day} ${end.month} ${end.year}`
  return `${formatLongDate(startIso)} – ${formatLongDate(endIso)}`
}

/** The date a reader cares about: when an event happens, or when news was published. */
export function displayDate(content: Pick<Content, 'type' | 'eventStartAt' | 'eventEndAt' | 'publishedAt'>): string {
  if (content.type === 'EVENT' && content.eventStartAt) return formatEventDates(content.eventStartAt, content.eventEndAt)
  return content.publishedAt ? formatLongDate(content.publishedAt) : 'Not published yet'
}

/** True while an event hasn't ended (same rule as the backend's `upcoming` filter). */
export function isUpcoming(content: Pick<Content, 'type' | 'eventStartAt' | 'eventEndAt'>, now = new Date()): boolean {
  if (content.type !== 'EVENT' || !content.eventStartAt) return false
  if (content.eventEndAt) return new Date(content.eventEndAt) >= now
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  return new Date(content.eventStartAt) >= startOfToday
}

/** The registration link of an event that hasn't ended (no point registering afterwards). */
export function registerUrlOf(content: Pick<Content, 'type' | 'eventStartAt' | 'eventEndAt' | 'registrationUrl'>): string | null {
  return content.registrationUrl && isUpcoming(content) ? content.registrationUrl : null
}

/** Markdown → plain text, enough for a preview. */
function plainText(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*]\([^)]*\)/g, '') // images
    .replace(/\[([^\]]*)]\([^)]*\)/g, '$1') // links → their text
    .replace(/^#{1,6}\s+/gm, '') // headings
    .replace(/^\s*[-*+]\s+/gm, '') // list bullets
    .replace(/[*_`>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** The excerpt, or the start of the body when there's none. */
export function excerptOf(content: Pick<Content, 'excerpt' | 'body'>, max = 200): string {
  if (content.excerpt) return content.excerpt
  const text = plainText(content.body ?? '')
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, '')}…` : text
}

/** URL of the cover image, if the attached file is an image. */
export function imageOf(content: Pick<Content, 'file'>): string | null {
  return content.file?.mimeType.startsWith('image/') ? content.file.url : null
}

/** ISO date → value for <input type="datetime-local"> in Kigali time ("2026-11-12T09:00"). */
export function toLocalInput(iso: string | null): string {
  if (!iso) return ''
  const local = new Date(new Date(iso).getTime() + 2 * 60 * 60 * 1000) // UTC+2
  return local.toISOString().slice(0, 16)
}

/** <input type="datetime-local"> value (Kigali time) → ISO with offset; empty → null. */
export function fromLocalInput(value: string): string | null {
  return value ? `${value}:00${KIGALI_OFFSET}` : null
}
