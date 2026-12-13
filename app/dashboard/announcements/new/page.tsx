'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { AnnouncementForm } from '@/components/dashboard/announcements/announcement-form'
import { PageHeader } from '@/components/dashboard/page-header'
import { useCan } from '@/hooks/use-auth'

export default function NewAnnouncementPage() {
  const canCreate = useCan('content:create')
  return (
    <>
      <Link href="/dashboard/announcements" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-rygn-blue-dark hover:underline">
        <ArrowLeft className="h-4 w-4" /> Announcements
      </Link>
      <PageHeader title="New announcement" description="Choose where the button leads, check the preview, and save." />
      {canCreate ? (
        <div className="max-w-4xl">
          <AnnouncementForm />
        </div>
      ) : (
        <p className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center font-semibold">You don’t have permission to create announcements.</p>
      )}
    </>
  )
}
