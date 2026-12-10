'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Archive, ExternalLink, Eye, EyeOff, Send } from 'lucide-react'
import { StatusBadge } from '@/components/brand/badge'
import { Button } from '@/components/brand/button'
import { useCan } from '@/hooks/use-auth'
import { useDeleteContent, useSetContentStatus } from '@/hooks/use-contents'
import type { Content, ContentStatus } from '@/lib/api/contents'
import { CONTENT_STATUS_LABELS, TYPE_LABELS, formatShortDate } from '@/lib/contents'
import { fullName } from '@/lib/users'

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-right font-medium text-rygn-navy">{value}</dd>
    </div>
  )
}

/** Status changes offered from each status. */
const NEXT: Record<ContentStatus, { status: ContentStatus; label: string; icon: typeof Send; variant: 'success' | 'outline' }[]> = {
  DRAFT: [
    { status: 'PUBLISHED', label: 'Publish', icon: Send, variant: 'success' },
    { status: 'ARCHIVED', label: 'Archive', icon: Archive, variant: 'outline' },
  ],
  PUBLISHED: [
    { status: 'DRAFT', label: 'Unpublish', icon: EyeOff, variant: 'outline' },
    { status: 'ARCHIVED', label: 'Archive', icon: Archive, variant: 'outline' },
  ],
  ARCHIVED: [
    { status: 'PUBLISHED', label: 'Publish again', icon: Eye, variant: 'success' },
    { status: 'DRAFT', label: 'Move to drafts', icon: EyeOff, variant: 'outline' },
  ],
}

/** Side panel of the editor: status, publish / unpublish / archive, delete. */
export function ContentActions({ content }: { content: Content }) {
  const router = useRouter()
  const canPublish = useCan('content:publish')
  const canDelete = useCan('content:delete')
  const setStatus = useSetContentStatus()
  const remove = useDeleteContent()
  const [confirming, setConfirming] = useState(false)

  return (
    <aside className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 xl:sticky xl:top-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-bold text-rygn-navy">{TYPE_LABELS[content.type]}</h2>
        <StatusBadge status={CONTENT_STATUS_LABELS[content.status]} />
      </div>

      <dl className="divide-y divide-gray-100 border-y border-gray-100">
        <Detail label="Created" value={`${formatShortDate(content.createdAt)}${content.createdBy ? ` by ${fullName(content.createdBy)}` : ''}`} />
        <Detail label="Last change" value={`${formatShortDate(content.updatedAt)}${content.updatedBy ? ` by ${fullName(content.updatedBy)}` : ''}`} />
        <Detail label="First published" value={formatShortDate(content.publishedAt, 'Never')} />
      </dl>

      {content.status === 'PUBLISHED' && (
        <a
          href={`/news/${content.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-sm font-semibold text-rygn-blue-dark hover:underline"
        >
          <ExternalLink className="h-4 w-4" /> View on the website
        </a>
      )}

      {canPublish ? (
        <div className="grid gap-2">
          {NEXT[content.status].map(({ status, label, icon: Icon, variant }) => (
            <Button key={status} variant={variant} disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: content.id, status })}>
              <Icon className="h-4 w-4" />
              {label}
            </Button>
          ))}
          <p className="text-xs text-gray-500">Save your changes first: publishing doesn’t save the form.</p>
        </div>
      ) : (
        <p className="text-sm text-gray-600">An administrator or someone with publishing rights will publish it.</p>
      )}

      {canDelete &&
        (confirming ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>Delete “{content.title}”? It disappears from the website and its file is removed.</p>
            <div className="mt-3 flex gap-2">
              <Button
                variant="danger"
                size="sm"
                disabled={remove.isPending}
                onClick={() => remove.mutate(content.id, { onSuccess: () => router.push('/dashboard/events') })}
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
