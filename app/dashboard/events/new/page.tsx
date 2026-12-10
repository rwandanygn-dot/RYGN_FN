'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { ContentForm } from '@/components/dashboard/content/content-form'
import { PageHeader } from '@/components/dashboard/page-header'
import { useCan } from '@/hooks/use-auth'

function NewPost() {
  // ?type=EVENT preselects an event (the "New event" button and quick actions).
  const type = useSearchParams().get('type') === 'EVENT' ? 'EVENT' : 'NEWS'
  return (
    <div className="max-w-3xl">
      <ContentForm defaultType={type} />
    </div>
  )
}

export default function NewPostPage() {
  const canCreate = useCan('content:create')
  return (
    <>
      <Link href="/dashboard/events" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-rygn-blue-dark hover:underline">
        <ArrowLeft className="h-4 w-4" /> Events & News
      </Link>
      <PageHeader title="New post" description="It's saved as a draft. Publish it when it's ready." />
      {canCreate ? (
        // useSearchParams (?type=) needs a Suspense boundary.
        <Suspense>
          <NewPost />
        </Suspense>
      ) : (
        <p className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center font-semibold">You don’t have permission to create posts.</p>
      )}
    </>
  )
}
