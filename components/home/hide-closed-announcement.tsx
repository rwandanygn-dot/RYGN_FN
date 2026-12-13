'use client'

import { useSyncExternalStore } from 'react'
import { DISMISSED_STORAGE_KEY } from '@/lib/announcements'

// Hides the homepage announcement a visitor already closed before the page is drawn, so it never flashes.
// components/home/home-announcement.tsx does the rest once React runs.
const script = `try{var k=localStorage.getItem(${JSON.stringify(DISMISSED_STORAGE_KEY)});if(k){var s=document.createElement('style');s.textContent='[data-announcement-key="'+k.replace(/[^\\w:-]/g,'')+'"]{display:none!important}';document.head.appendChild(s)}}catch(e){}`

const noop = () => () => {}

/**
 * The inline script only matters in the HTML sent by the server. It is rendered there and while hydrating,
 * never in a fresh client render, where React would warn that scripts don't run.
 */
export function HideClosedAnnouncement() {
  const fromServer = useSyncExternalStore(noop, () => false, () => true)
  return fromServer ? <script dangerouslySetInnerHTML={{ __html: script }} /> : null
}
