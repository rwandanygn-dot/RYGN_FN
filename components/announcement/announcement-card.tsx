import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowRight, CalendarDays, ExternalLink, MapPin, X } from 'lucide-react'
import type { AnnouncementVariant, PublicAnnouncement } from '@/lib/api/announcements'
import { formatEventDates } from '@/lib/contents'
import { cn } from '@/lib/utils'

/** The website's navy and green, each with the other colour as accent. */
const THEMES: Record<AnnouncementVariant, { card: string; chip: string; glow: string; cta: string }> = {
  NAVY: {
    card: 'bg-[#1a3a52]',
    chip: 'bg-[#2d9c4a]',
    glow: 'bg-[#2d9c4a]/30',
    cta: 'bg-[#2d9c4a] hover:bg-[#258a40]',
  },
  GREEN: {
    card: 'bg-[#2d9c4a]',
    chip: 'bg-[#1a3a52]',
    glow: 'bg-white/20',
    cta: 'bg-[#1a3a52] hover:bg-[#0f2847]',
  },
}

interface AnnouncementCardProps {
  announcement: PublicAnnouncement
  /** "In 4 days", "Happening now"… (computed in the browser, so it is never stale). */
  countdown?: string | null
  /** Shows the close button. */
  onClose?: () => void
  /** Dashboard preview: the button doesn't navigate. */
  preview?: boolean
}

/** The homepage announcement card. Used by the homepage and by the dashboard preview, so both look the same. */
export function AnnouncementCard({ announcement: a, countdown, onClose, preview = false }: AnnouncementCardProps) {
  const theme = THEMES[a.variant]
  // With a registration link, Register is the main button and the card's own button becomes the second one.
  const registerUrl = a.registerUrl && a.registerUrl !== a.href ? a.registerUrl : null
  const buttonBase = 'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-6 py-3 font-semibold text-white transition-colors'
  const ctaClass = cn(buttonBase, registerUrl ? 'border border-white/40 hover:bg-white/10' : theme.cta)
  const cta: ReactNode = (
    <>
      {a.ctaLabel}
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </>
  )

  return (
    // @container: the layout follows the card's own width (full page on the homepage, a column in the dashboard).
    <div className={cn('@container relative overflow-hidden rounded-2xl text-white shadow-lg', theme.card)}>
      {/* Soft glow in the accent colour. */}
      <div aria-hidden="true" className={cn('pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full blur-3xl', theme.glow)} />

      <div className="relative flex flex-col gap-5 p-5 @2xl:flex-row @2xl:items-center @2xl:p-6 @2xl:pr-14">
        {a.imageUrl && (
          // Plain <img>: a Cloudinary URL, already resized to WebP.
          <img src={a.imageUrl} alt="" className="h-40 w-full shrink-0 rounded-xl object-cover @2xl:h-28 @2xl:w-44" />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={cn('rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide', theme.chip)}>
              {a.event ? (countdown === 'Happening now' ? 'Event' : 'Upcoming event') : 'Announcement'}
            </span>
            {countdown && <span className="text-sm font-semibold text-white/90">{countdown}</span>}
          </div>

          <h2 className="mt-3 text-xl font-bold leading-snug @2xl:text-2xl">{a.title || 'Your title'}</h2>

          {a.event && (
            <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/85">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                {formatEventDates(a.event.startAt, a.event.endAt)}
              </span>
              {a.event.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {a.event.location}
                </span>
              )}
            </p>
          )}

          {a.message && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/80 @2xl:text-base">{a.message}</p>}
        </div>

        <div className="flex shrink-0 flex-col gap-3 @lg:flex-row">
          {registerUrl &&
            (preview ? (
              <span className={cn(buttonBase, theme.cta)}>
                Register <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </span>
            ) : (
              <a href={registerUrl} target="_blank" rel="noopener noreferrer" className={cn(buttonBase, theme.cta)}>
                Register <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            ))}
          {preview ? (
            <span className={ctaClass}>{cta}</span>
          ) : /^https?:\/\//.test(a.href) ? (
            <a href={a.href} target="_blank" rel="noopener noreferrer" className={ctaClass}>
              {cta}
            </a>
          ) : (
            <Link href={a.href} className={ctaClass}>
              {cta}
            </Link>
          )}
        </div>
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close this announcement"
          className="absolute right-3 top-3 rounded-full bg-black/20 p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white @2xl:bg-transparent"
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  )
}
