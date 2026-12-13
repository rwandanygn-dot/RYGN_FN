'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { AnnouncementActions } from '@/components/dashboard/announcements/announcement-actions'
import { AnnouncementForm } from '@/components/dashboard/announcements/announcement-form'
import { PageHeader } from '@/components/dashboard/page-header'
import { useAnnouncement } from '@/hooks/use-announcements'

export default function EditAnnouncementPage() {
  const { id } = useParams<{ id: string }>()
  const { data: announcement, error, isPending } = useAnnouncement(id)

  return (
    <>
      <Link href="/dashboard/announcements" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-rygn-blue-dark hover:underline">
        <ArrowLeft className="h-4 w-4" /> Announcements
      </Link>
      {isPending ? (
        <Loader2 className="mx-auto mt-16 h-8 w-8 animate-spin text-rygn-blue" aria-label="Loading" />
      ) : error || !announcement ? (
        <p className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center font-semibold">
          {error?.status === 404 ? 'This announcement doesn’t exist or was deleted.' : (error?.message ?? 'Couldn’t load this announcement.')}
        </p>
      ) : (
        <>
          <PageHeader
            title={announcement.title || announcement.content?.title || 'Announcement'}
            description="Changes show on the homepage within a minute."
          />
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            {/* Re-mount after each save so the form restarts from what the server stored. */}
            <AnnouncementForm key={announcement.updatedAt} announcement={announcement} />
            <AnnouncementActions announcement={announcement} />
          </div>
        </>
      )}
    </>
  )
}
