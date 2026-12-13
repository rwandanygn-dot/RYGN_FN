'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, Loader2, Megaphone, Plus, Sparkles } from 'lucide-react'
import { AnnouncementCard } from '@/components/announcement/announcement-card'
import { StatusBadge } from '@/components/brand/badge'
import { Button, ButtonLink } from '@/components/brand/button'
import { PageHeader } from '@/components/dashboard/page-header'
import { useActiveAnnouncement, useAnnouncements, useUpdateAnnouncement } from '@/hooks/use-announcements'
import { useCan } from '@/hooks/use-auth'
import type { Announcement, AnnouncementStatus } from '@/lib/api/announcements'
import { ANNOUNCEMENT_STATUS_LABELS, destinationOf, eventCountdown, formatSchedule } from '@/lib/announcements'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 10
const DESCRIPTION = 'A card at the top of the homepage that points visitors to an event or a page.'
const FILTERS: { label: string; status?: AnnouncementStatus }[] = [
  { label: 'All' },
  { label: 'Live', status: 'LIVE' },
  { label: 'Scheduled', status: 'SCHEDULED' },
  { label: 'Off', status: 'OFF' },
  { label: 'Expired', status: 'EXPIRED' },
]
const editHref = (id: string) => `/dashboard/announcements/${id}`

/** Exactly what the homepage shows right now (it refreshes within a minute of a change). */
function OnHomepageNow() {
  const { data: active, isPending } = useActiveAnnouncement()

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6">
      <h2 className="font-heading text-lg font-bold text-rygn-navy">On the homepage now</h2>
      {isPending ? (
        <Loader2 className="mx-auto my-8 h-6 w-6 animate-spin text-rygn-blue" aria-label="Loading" />
      ) : active ? (
        <>
          {active.source === 'NEXT_EVENT' && (
            <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
              <Sparkles className="h-4 w-4 text-rygn-blue-dark" />
              Shown automatically: your next published event. Create an announcement to choose what’s shown instead.
            </p>
          )}
          <div className="mt-4">
            <AnnouncementCard announcement={active} countdown={eventCountdown(active.event, Date.now())} preview />
          </div>
        </>
      ) : (
        <p className="mt-2 text-sm text-gray-600">
          Nothing right now. Create an announcement, or publish an event happening in the next 30 days: it’s shown automatically.
        </p>
      )}
    </section>
  )
}

function AnnouncementRow({ a, canPublish }: { a: Announcement; canPublish: boolean }) {
  const update = useUpdateAnnouncement()
  return (
    <li className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center">
      <span className={cn('hidden h-10 w-1.5 shrink-0 rounded-full sm:block', a.variant === 'NAVY' ? 'bg-[#1a3a52]' : 'bg-[#2d9c4a]')} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <Link href={editHref(a.id)} className="font-semibold text-rygn-navy hover:underline">
          {a.title || a.content?.title || 'Untitled'}
        </Link>
        <p className="truncate text-sm text-gray-600">→ {destinationOf(a)}</p>
        <p className="text-xs text-gray-500">{formatSchedule(a)}</p>
        {a.warning && (
          <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-rygn-yellow-dark">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            {a.warning}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <StatusBadge status={ANNOUNCEMENT_STATUS_LABELS[a.status]} />
        {canPublish && (
          <Button
            variant="outline"
            size="sm"
            disabled={update.isPending}
            onClick={() => update.mutate({ id: a.id, input: { isActive: !a.isActive } })}
          >
            {a.isActive ? 'Switch off' : 'Switch on'}
          </Button>
        )}
        <ButtonLink href={editHref(a.id)} variant="ghost" size="sm">
          Edit
        </ButtonLink>
      </div>
    </li>
  )
}

function AnnouncementsView() {
  const [status, setStatus] = useState<AnnouncementStatus>()
  const [page, setPage] = useState(1)
  const { data, error, isPending, refetch } = useAnnouncements({ page, limit: PAGE_SIZE, status })
  const canCreate = useCan('content:create')
  const canPublish = useCan('content:publish')
  const items = data?.items ?? []
  const meta = data?.meta

  return (
    <>
      <PageHeader
        title="Announcements"
        description={DESCRIPTION}
        actions={
          canCreate && (
            <ButtonLink href="/dashboard/announcements/new" variant="success">
              <Plus className="h-5 w-5" />
              New announcement
            </ButtonLink>
          )
        }
      />

      <OnHomepageNow />

      <section className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="flex flex-wrap gap-2 border-b border-gray-200 p-6" role="group" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={status === f.status}
              onClick={() => {
                setStatus(f.status)
                setPage(1)
              }}
              className={cn(
                'rounded-full px-5 py-2.5 text-sm font-semibold transition',
                status === f.status ? 'bg-rygn-green text-white' : 'border border-gray-200 hover:bg-gray-50',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {isPending ? (
          <div className="flex justify-center py-16" role="status" aria-label="Loading announcements">
            <Loader2 className="h-8 w-8 animate-spin text-rygn-blue" />
          </div>
        ) : error ? (
          <div className="px-6 py-16 text-center">
            <p className="font-semibold">Couldn’t load announcements.</p>
            <p className="mt-1 text-sm text-gray-600">{error.message}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <Megaphone className="h-10 w-10 text-rygn-blue" />
            <p className="mt-3 font-semibold text-rygn-navy">{status ? 'Nothing here.' : 'No announcements yet.'}</p>
            {!status && canCreate && (
              <p className="mt-1 max-w-md text-sm text-gray-600">
                Promote an upcoming event on the homepage in a minute: choose the event, check the preview, done.
              </p>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map((a) => (
              <AnnouncementRow key={a.id} a={a} canPublish={canPublish} />
            ))}
          </ul>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-end gap-2 border-t border-gray-200 px-6 py-4 text-sm">
            <Button variant="outline" size="sm" disabled={meta.page <= 1} onClick={() => setPage((p) => p - 1)}>
              Prev
            </Button>
            <span className="px-2 text-gray-600">
              Page {meta.page} of {meta.totalPages}
            </span>
            <Button variant="outline" size="sm" disabled={meta.page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        )}
      </section>
    </>
  )
}

export default function AnnouncementsPage() {
  // The nav hides this page without content:read; this covers a typed URL.
  if (!useCan('content:read')) {
    return (
      <>
        <PageHeader title="Announcements" description={DESCRIPTION} />
        <p className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center font-semibold">
          You don’t have permission to view announcements.
        </p>
      </>
    )
  }
  return <AnnouncementsView />
}
