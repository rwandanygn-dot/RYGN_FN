'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, ExternalLink, Eye, EyeOff } from 'lucide-react'
import { StatusBadge } from '@/components/brand/badge'
import { Button } from '@/components/brand/button'
import { useDeleteAnnouncement, useUpdateAnnouncement } from '@/hooks/use-announcements'
import { useCan } from '@/hooks/use-auth'
import type { Announcement } from '@/lib/api/announcements'
import { ANNOUNCEMENT_STATUS_LABELS, formatSchedule } from '@/lib/announcements'
import { formatShortDate } from '@/lib/contents'
import { fullName } from '@/lib/users'

/** What each state means, in plain words. */
const STATUS_HELP: Record<Announcement['status'], string> = {
  LIVE: 'On the homepage now.',
  SCHEDULED: 'Shows on the homepage when its start time comes.',
  EXPIRED: 'Its end date has passed. Change “Until” to show it again.',
  OFF: 'Switched off: saved, but not shown.',
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-right font-medium text-rygn-navy">{value}</dd>
    </div>
  )
}

/** Side panel of the announcement editor: state, switch on/off, delete. */
export function AnnouncementActions({ announcement: a }: { announcement: Announcement }) {
  const router = useRouter()
  const canPublish = useCan('content:publish')
  const canDelete = useCan('content:delete')
  const update = useUpdateAnnouncement()
  const remove = useDeleteAnnouncement()
  const [confirming, setConfirming] = useState(false)

  return (
    <aside className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 xl:sticky xl:top-6">
      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-bold text-rygn-navy">Status</h2>
          <StatusBadge status={ANNOUNCEMENT_STATUS_LABELS[a.status]} />
        </div>
        <p className="mt-2 text-sm text-gray-600">{a.warning ? 'Live, but not on the homepage:' : STATUS_HELP[a.status]}</p>
        {a.warning && (
          <p className="mt-2 flex gap-2 rounded-lg bg-rygn-yellow/15 p-3 text-sm text-rygn-yellow-dark">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {a.warning}
          </p>
        )}
      </div>

      <dl className="divide-y divide-gray-100 border-y border-gray-100">
        <div className="py-2 text-sm">
          <dt className="text-gray-500">Shown</dt>
          <dd className="mt-0.5 font-medium text-rygn-navy">{formatSchedule(a)}</dd>
        </div>
        <Detail label="Created" value={`${formatShortDate(a.createdAt)}${a.createdBy ? ` by ${fullName(a.createdBy)}` : ''}`} />
        <Detail label="Last change" value={`${formatShortDate(a.updatedAt)}${a.updatedBy ? ` by ${fullName(a.updatedBy)}` : ''}`} />
      </dl>

      {a.status === 'LIVE' && !a.warning && (
        <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm font-semibold text-rygn-blue-dark hover:underline">
          <ExternalLink className="h-4 w-4" /> See it on the homepage
        </a>
      )}

      {canPublish ? (
        <Button
          variant={a.isActive ? 'outline' : 'success'}
          className="w-full"
          disabled={update.isPending}
          onClick={() => update.mutate({ id: a.id, input: { isActive: !a.isActive } })}
        >
          {a.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {a.isActive ? 'Switch off' : 'Switch on'}
        </Button>
      ) : (
        <p className="text-sm text-gray-600">Someone with publishing rights switches announcements on or off.</p>
      )}

      {canDelete &&
        (confirming ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>Delete this announcement? To only hide it, switch it off instead.</p>
            <div className="mt-3 flex gap-2">
              <Button
                variant="danger"
                size="sm"
                disabled={remove.isPending}
                onClick={() => remove.mutate(a.id, { onSuccess: () => router.push('/dashboard/announcements') })}
              >
                {remove.isPending ? 'Deleting…' : 'Yes, delete'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="ghostDanger" className="w-full" onClick={() => setConfirming(true)}>
            Delete
          </Button>
        ))}
    </aside>
  )
}
