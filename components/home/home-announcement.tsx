'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { AnnouncementCard } from '@/components/announcement/announcement-card'
import type { PublicAnnouncement } from '@/lib/api/announcements'
import { DISMISSED_STORAGE_KEY, eventCountdown } from '@/lib/announcements'

// The card a visitor closed is remembered in their browser (only the last one: a new or edited card shows again).
const listeners = new Set<() => void>()

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  window.addEventListener('storage', onChange) // closed in another tab
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('storage', onChange)
  }
}

function readClosedKey(): string | null {
  try {
    return localStorage.getItem(DISMISSED_STORAGE_KEY)
  } catch {
    return null // storage blocked: the card just can't stay closed
  }
}

function close(key: string) {
  try {
    localStorage.setItem(DISMISSED_STORAGE_KEY, key)
  } catch {
    /* storage blocked */
  }
  listeners.forEach((listener) => listener())
}

/** The announcement at the top of the homepage. Hides itself once closed or once its end date passes. */
export function HomeAnnouncement({ announcement }: { announcement: PublicAnnouncement }) {
  const closedKey = useSyncExternalStore(subscribe, readClosedKey, () => null)
  // The time is read in the browser only (the page itself is cached), and refreshed every minute.
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const expired = now !== null && announcement.endsAt !== null && new Date(announcement.endsAt).getTime() <= now
  if (closedKey === announcement.key || expired) return null

  return (
    // data-announcement-key lets app/layout.tsx hide a closed card before the page is drawn (no flash).
    <section data-announcement-key={announcement.key} aria-label="Announcement" className="bg-gray-50 pt-6 md:pt-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <AnnouncementCard
          announcement={announcement}
          countdown={now === null ? null : eventCountdown(announcement.event, now)}
          onClose={() => close(announcement.key)}
        />
      </div>
    </section>
  )
}
