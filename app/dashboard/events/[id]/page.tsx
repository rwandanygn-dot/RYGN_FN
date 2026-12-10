'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { ContentActions } from '@/components/dashboard/content/content-actions'
import { ContentForm } from '@/components/dashboard/content/content-form'
import { PageHeader } from '@/components/dashboard/page-header'
import { useContent } from '@/hooks/use-contents'

export default function EditPostPage() {
  const { id } = useParams<{ id: string }>()
  const { data: content, error, isPending } = useContent(id)

  return (
    <>
      <Link href="/dashboard/events" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-rygn-blue-dark hover:underline">
        <ArrowLeft className="h-4 w-4" /> Events & News
      </Link>
      {isPending ? (
        <Loader2 className="mx-auto mt-16 h-8 w-8 animate-spin text-rygn-blue" aria-label="Loading" />
      ) : error || !content ? (
        <p className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center font-semibold">
          {error?.status === 404 ? 'This post doesn’t exist or was deleted.' : (error?.message ?? 'Couldn’t load this post.')}
        </p>
      ) : (
        <>
          <PageHeader title={content.title} description="Changes to a published post show on the website within a minute." />
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            {/* Re-mount after each save so the form restarts from what the server stored. */}
            <ContentForm key={content.updatedAt} content={content} />
            <ContentActions content={content} />
          </div>
        </>
      )}
    </>
  )
}
