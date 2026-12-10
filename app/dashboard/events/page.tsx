'use client'

import { useState } from 'react'
import { Loader2, Plus, Search } from 'lucide-react'
import { DOT_TONE, STATUS_TONE } from '@/components/brand/badge'
import { Button, ButtonLink } from '@/components/brand/button'
import { SelectInput, TextInput } from '@/components/brand/form'
import { PageHeader } from '@/components/dashboard/page-header'
import { PostsTable } from '@/components/dashboard/posts-table'
import { useCan } from '@/hooks/use-auth'
import { useContentStats, useContents } from '@/hooks/use-contents'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import type { ContentStatus, ContentType } from '@/lib/api/contents'
import { CONTENT_STATUSES, CONTENT_STATUS_LABELS } from '@/lib/contents'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 10
const DESCRIPTION = 'Write, publish and archive the news and events shown on the website.'

const TYPE_FILTERS: { label: string; type?: ContentType }[] = [
  { label: 'All' },
  { label: 'News', type: 'NEWS' },
  { label: 'Events', type: 'EVENT' },
]
const STATUS_OPTIONS = CONTENT_STATUSES.map((s) => ({ value: s, label: CONTENT_STATUS_LABELS[s] }))
const STATUS_CARD_LABELS: Record<ContentStatus, string> = { DRAFT: 'Drafts', PUBLISHED: 'Published', ARCHIVED: 'Archived' }

function EventsView() {
  const [type, setType] = useState<ContentType>()
  const [status, setStatus] = useState<ContentStatus | ''>('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const debouncedSearch = useDebouncedValue(search)
  const { data, error, isPending, isFetching, refetch } = useContents({
    page,
    limit: PAGE_SIZE,
    type,
    status: status || undefined,
    search: debouncedSearch || undefined,
    sortBy: 'updatedAt',
  })
  const stats = useContentStats().data
  const upcoming = useContents({ limit: 1, upcoming: true }).data?.meta.total
  const canCreate = useCan('content:create')

  const posts = data?.items ?? []
  const meta = data?.meta

  return (
    <>
      <PageHeader
        title="Events & News"
        description={DESCRIPTION}
        actions={
          canCreate && (
            <>
              <ButtonLink href="/dashboard/events/new?type=NEWS" variant="outline">
                <Plus className="h-5 w-5" />
                New news
              </ButtonLink>
              <ButtonLink href="/dashboard/events/new?type=EVENT">
                <Plus className="h-5 w-5" />
                New event
              </ButtonLink>
            </>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {CONTENT_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            onClick={() => {
              setStatus(status === s ? '' : s)
              setPage(1)
            }}
            className={cn(
              'flex items-center gap-3 rounded-2xl border bg-white px-6 py-5 text-left transition',
              status === s ? 'border-rygn-blue ring-2 ring-rygn-blue/20' : 'border-gray-200 hover:border-gray-300',
            )}
          >
            <span className={cn('h-2.5 w-2.5 rounded-full', DOT_TONE[STATUS_TONE[CONTENT_STATUS_LABELS[s]]])} />
            <span className="flex-1 font-medium text-gray-600">{STATUS_CARD_LABELS[s]}</span>
            <span className="font-heading text-2xl font-extrabold">{stats?.totals.byStatus[s] ?? '—'}</span>
          </button>
        ))}
        <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-6 py-5">
          <span className="h-2.5 w-2.5 rounded-full bg-rygn-navy" />
          <span className="flex-1 font-medium text-gray-600">Upcoming events</span>
          <span className="font-heading text-2xl font-extrabold">{upcoming ?? '—'}</span>
        </div>
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 p-6">
          <div className="flex gap-2" role="group" aria-label="Filter by type">
            {TYPE_FILTERS.map((f) => {
              const active = type === f.type
              return (
                <button
                  key={f.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setType(f.type)
                    setPage(1)
                  }}
                  className={cn(
                    'rounded-full px-5 py-2.5 text-sm font-semibold transition',
                    active ? 'bg-rygn-green text-white' : 'border border-gray-200 hover:bg-gray-50',
                  )}
                >
                  {f.label}
                </button>
              )
            })}
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-3">
            {isFetching && !isPending && <Loader2 className="h-5 w-5 animate-spin text-rygn-blue" aria-label="Updating" />}
            <SelectInput
              size="md"
              options={STATUS_OPTIONS}
              placeholder="All statuses"
              aria-label="Status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as ContentStatus | '')
                setPage(1)
              }}
            />
            <TextInput
              type="search"
              icon={Search}
              size="md"
              placeholder="Search title, category, text…"
              aria-label="Search posts"
              maxLength={100}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="w-full sm:w-72"
            />
          </div>
        </div>

        {isPending ? (
          <div className="flex justify-center py-16" role="status" aria-label="Loading posts">
            <Loader2 className="h-8 w-8 animate-spin text-rygn-blue" />
          </div>
        ) : error ? (
          <div className="px-6 py-16 text-center">
            <p className="font-semibold">Couldn’t load posts.</p>
            <p className="mt-1 text-sm text-gray-600">{error.message}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <PostsTable posts={posts} full />
        )}

        {meta && meta.total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-6 py-4 text-sm">
            <span className="text-gray-600">
              Showing {(meta.page - 1) * meta.limit + 1}–{(meta.page - 1) * meta.limit + posts.length} of {meta.total} posts
            </span>
            <div className="flex items-center gap-2">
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
          </div>
        )}
      </section>
    </>
  )
}

export default function EventsNewsPage() {
  // The nav hides this page without content:read; this covers a typed URL.
  if (!useCan('content:read')) {
    return (
      <>
        <PageHeader title="Events & News" description={DESCRIPTION} />
        <p className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center font-semibold">
          You don’t have permission to view posts.
        </p>
      </>
    )
  }
  return <EventsView />
}
