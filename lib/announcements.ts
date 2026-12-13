import type { Announcement, AnnouncementContent, AnnouncementStatus, PublicAnnouncement } from '@/lib/api/announcements'
import type { Content } from '@/lib/api/contents'
import { TIME_ZONE, imageOf } from '@/lib/contents'

/** Labels match STATUS_TONE in components/brand/badge, so badges get the right colour. */
export const ANNOUNCEMENT_STATUS_LABELS: Record<AnnouncementStatus, string> = {
  LIVE: 'Live',
  SCHEDULED: 'Scheduled',
  EXPIRED: 'Expired',
  OFF: 'Off',
}

/** localStorage key holding the `key` of the card a visitor closed (read early by app/layout.tsx too). */
export const DISMISSED_STORAGE_KEY = 'rygn:announcement-closed'

const DAY_MS = 24 * 60 * 60 * 1000
/** Day number in Rwanda's time (UTC+2), to count calendar days rather than 24-hour periods. */
const kigaliDay = (time: number) => Math.floor((time + 2 * 60 * 60 * 1000) / DAY_MS)

/** "Happening now", "Today", "Tomorrow", "In 4 days" (within a month), or null. */
export function eventCountdown(event: PublicAnnouncement['event'], now: number): string | null {
  if (!event) return null
  const start = new Date(event.startAt).getTime()
  const end = event.endAt ? new Date(event.endAt).getTime() : null
  if (start <= now && (end ? now <= end : kigaliDay(now) === kigaliDay(start))) return 'Happening now'

  const days = kigaliDay(start) - kigaliDay(now)
  if (days < 0) return null
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return days <= 30 ? `In ${days} days` : null
}

/** A post from the content list, in the shape an announcement links to. */
export function toAnnouncementContent(content: Content): AnnouncementContent {
  return {
    id: content.id,
    slug: content.slug,
    title: content.title,
    status: content.status,
    type: content.type,
    excerpt: content.excerpt,
    eventStartAt: content.eventStartAt,
    eventEndAt: content.eventEndAt,
    location: content.location,
    registrationUrl: content.registrationUrl,
    imageUrl: imageOf(content),
  }
}

/** The card exactly as the homepage will show it, from an announcement (saved or being edited). */
export function toPublicAnnouncement(
  a: Pick<Announcement, 'title' | 'message' | 'ctaLabel' | 'linkType' | 'url' | 'variant' | 'endsAt'> & {
    content: AnnouncementContent | null
    key?: string
  },
): PublicAnnouncement {
  const content = a.linkType === 'CONTENT' ? a.content : null
  const href = a.linkType === 'CONTENT' ? (content ? `/news/${content.slug}` : '#') : a.linkType === 'URL' ? a.url || '#' : '/news#upcoming'
  return {
    key: a.key ?? 'preview',
    source: 'ANNOUNCEMENT',
    title: a.title || content?.title || '',
    message: a.message || content?.excerpt || null,
    ctaLabel: a.ctaLabel,
    href,
    variant: a.variant,
    imageUrl: content?.imageUrl ?? null,
    event:
      content?.type === 'EVENT' && content.eventStartAt
        ? { startAt: content.eventStartAt, endAt: content.eventEndAt, location: content.location }
        : null,
    registerUrl: content?.type === 'EVENT' ? content.registrationUrl : null,
    endsAt: a.endsAt,
  }
}

/** Short text for where the button leads. */
export function destinationOf(a: Pick<Announcement, 'linkType' | 'url' | 'content'>): string {
  if (a.linkType === 'NEWS_PAGE') return 'News & Events page'
  if (a.linkType === 'URL') return a.url ?? '—'
  return a.content?.title ?? 'Deleted post'
}

/** When a linked event is over: its end, or the end of the day it starts (same rule as the backend). */
export function eventEndOf(content: Pick<AnnouncementContent, 'type' | 'eventStartAt' | 'eventEndAt'>): string | null {
  if (content.type !== 'EVENT' || !content.eventStartAt) return null
  if (content.eventEndAt) return content.eventEndAt
  const day = new Date(new Date(content.eventStartAt).getTime() + 2 * 60 * 60 * 1000).toISOString().slice(0, 10)
  return new Date(`${day}T23:59:59+02:00`).toISOString()
}

/** "14 Dec 2026, 09:00" in Rwanda's time. */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso))
}

/** "14 Dec 2026, 09:00 → 19 Dec 2026, 23:59", or "From … · until switched off". */
export function formatSchedule(a: Pick<Announcement, 'startsAt' | 'endsAt'>): string {
  return a.endsAt ? `${formatDateTime(a.startsAt)} → ${formatDateTime(a.endsAt)}` : `From ${formatDateTime(a.startsAt)} · until switched off`
}
