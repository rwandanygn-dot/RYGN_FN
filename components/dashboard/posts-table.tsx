import Link from 'next/link'
import { MapPin, Pencil } from 'lucide-react'
import { StatusBadge } from '@/components/brand/badge'
import { buttonVariants } from '@/components/brand/button'
import type { Content } from '@/lib/api/contents'
import { CONTENT_STATUS_LABELS, TYPE_LABELS, formatEventDates, formatShortDate } from '@/lib/contents'
import { fullName } from '@/lib/users'
import { Td, Th } from './panel'

export const editHref = (id: string) => `/dashboard/events/${id}`

/** Events & news table. The overview shows a compact version; the Events & News page adds dates and an edit button. */
export function PostsTable({ posts, full = false, emptyText = 'No posts match your filters.' }: { posts: Content[]; full?: boolean; emptyText?: string }) {
  if (posts.length === 0) {
    return <p className="px-6 py-12 text-center text-sm text-gray-500">{emptyText}</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="border-b border-gray-200">
          <tr>
            <Th>Title</Th>
            <Th>Type</Th>
            {full && <Th>When</Th>}
            <Th>Author</Th>
            <Th>Status</Th>
            <Th>Updated</Th>
            {full && <Th className="sr-only">Actions</Th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {posts.map((post) => (
            <tr key={post.id} className="hover:bg-rygn-surface/60">
              <Td>
                <Link href={editHref(post.id)} className="font-semibold text-rygn-navy hover:underline">
                  {post.title}
                </Link>
                {post.category && <p className="mt-0.5 text-xs text-gray-500">{post.category}</p>}
              </Td>
              <Td className="text-gray-600">{TYPE_LABELS[post.type]}</Td>
              {full && (
                <Td className="text-gray-600">
                  {post.type === 'EVENT' && post.eventStartAt ? (
                    <>
                      <span className="whitespace-nowrap">{formatEventDates(post.eventStartAt, post.eventEndAt)}</span>
                      {post.location && (
                        <span className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                          <MapPin className="h-3 w-3" /> {post.location}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="whitespace-nowrap">{post.publishedAt ? `Published ${formatShortDate(post.publishedAt)}` : '—'}</span>
                  )}
                </Td>
              )}
              <Td className="whitespace-nowrap text-gray-600">{post.createdBy ? fullName(post.createdBy) : '—'}</Td>
              <Td>
                <StatusBadge status={CONTENT_STATUS_LABELS[post.status]} />
              </Td>
              <Td className="whitespace-nowrap text-gray-600">{formatShortDate(post.updatedAt)}</Td>
              {full && (
                <Td className="text-right">
                  <Link href={editHref(post.id)} className={buttonVariants({ variant: 'outline', size: 'sm' })} aria-label={`Edit ${post.title}`}>
                    <Pencil className="h-4 w-4" />
                    Edit
                  </Link>
                </Td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
