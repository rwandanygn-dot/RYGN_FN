'use client'

import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarDays, Link2, Loader2, Newspaper, Search } from 'lucide-react'
import { AnnouncementCard } from '@/components/announcement/announcement-card'
import { Button } from '@/components/brand/button'
import { Field, TextInput } from '@/components/brand/form'
import { useCreateAnnouncement, useUpdateAnnouncement } from '@/hooks/use-announcements'
import { useCan } from '@/hooks/use-auth'
import { useContents } from '@/hooks/use-contents'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import {
  ANNOUNCEMENT_LIMITS,
  DEFAULT_CTA_LABEL,
  type Announcement,
  type AnnouncementContent,
  type AnnouncementInput,
  type AnnouncementLinkType,
  type AnnouncementVariant,
} from '@/lib/api/announcements'
import { eventCountdown, eventEndOf, toAnnouncementContent, toPublicAnnouncement } from '@/lib/announcements'
import { TYPE_LABELS, formatEventDates, fromLocalInput, toLocalInput } from '@/lib/contents'
import { cn } from '@/lib/utils'

interface FormValues {
  linkType: AnnouncementLinkType
  content: AnnouncementContent | null
  url: string
  title: string
  message: string
  ctaLabel: string
  variant: AnnouncementVariant
  /** <input type="datetime-local"> values, Kigali time. An empty start means "now". */
  starts: string
  ends: string
  isActive: boolean
}

const toValues = (a?: Announcement): FormValues => ({
  linkType: a?.linkType ?? 'CONTENT',
  content: a?.content ?? null,
  url: a?.url ?? '',
  title: a?.title ?? '',
  message: a?.message ?? '',
  ctaLabel: a?.ctaLabel ?? DEFAULT_CTA_LABEL,
  variant: a?.variant ?? 'NAVY',
  starts: a ? toLocalInput(a.startsAt) : '',
  ends: toLocalInput(a?.endsAt ?? null),
  isActive: a?.isActive ?? true,
})

const orNull = (value: string) => value.trim() || null
const nowLocal = () => toLocalInput(new Date().toISOString())

function toInput(values: FormValues, canPublish: boolean, isEdit: boolean): AnnouncementInput {
  return {
    linkType: values.linkType,
    contentId: values.linkType === 'CONTENT' ? (values.content?.id ?? null) : null,
    url: values.linkType === 'URL' ? orNull(values.url) : null,
    title: orNull(values.title),
    message: orNull(values.message),
    ctaLabel: values.ctaLabel.trim() || DEFAULT_CTA_LABEL,
    variant: values.variant,
    ...(values.starts ? { startsAt: fromLocalInput(values.starts)! } : isEdit && { startsAt: new Date().toISOString() }),
    endsAt: fromLocalInput(values.ends),
    // The switch is on the side panel when editing; on create only people who can publish choose.
    ...(!isEdit && canPublish && { isActive: values.isActive }),
  }
}

/** Same rules as the backend, checked before sending so mistakes show at once. */
function validate(values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {}
  if (values.linkType === 'CONTENT' && !values.content) errors.contentId = 'Choose the event or story to link to'
  if (values.linkType === 'URL') {
    const url = values.url.trim()
    if (!url) errors.url = 'Required'
    else if (!/^\/(?!\/)/.test(url) && !/^https?:\/\/\S+\.\S+/.test(url)) {
      errors.url = 'Use a full address (https://…) or a page of this site (/about)'
    }
  }
  if (values.linkType !== 'CONTENT' && !values.title.trim()) errors.title = 'Required'
  if (values.ends && values.ends <= (values.starts || nowLocal())) errors.endsAt = 'Must be after the start'
  return errors
}

const inputClass = (error?: string) =>
  cn(
    'w-full rounded-lg border bg-white px-4 text-sm text-rygn-navy outline-none transition-colors placeholder:text-gray-500 focus:ring-2 disabled:opacity-60',
    error ? 'border-red-400 focus:ring-red-100' : 'border-gray-200 focus:border-rygn-blue focus:ring-rygn-blue/20',
  )

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6">
      <h2 className="font-heading text-lg font-bold text-rygn-navy">{title}</h2>
      {description && <p className="mt-1 text-sm text-gray-600">{description}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  )
}

function Counter({ value, max }: { value: string; max: number }) {
  return <span className={cn(value.length > max ? 'text-red-600' : 'text-gray-500')}>{value.length}/{max}</span>
}

const LINK_OPTIONS: { type: AnnouncementLinkType; label: string; hint: string; icon: typeof Link2 }[] = [
  { type: 'CONTENT', label: 'An event or story', hint: 'Its page on the website', icon: CalendarDays },
  { type: 'NEWS_PAGE', label: 'News & Events page', hint: 'All upcoming events', icon: Newspaper },
  { type: 'URL', label: 'Another link', hint: 'A page or website', icon: Link2 },
]

const VARIANTS: { variant: AnnouncementVariant; label: string; swatch: string }[] = [
  { variant: 'NAVY', label: 'Navy', swatch: 'bg-[#1a3a52]' },
  { variant: 'GREEN', label: 'Green', swatch: 'bg-[#2d9c4a]' },
]

const contentDate = (c: AnnouncementContent) =>
  c.type === 'EVENT' && c.eventStartAt ? formatEventDates(c.eventStartAt, c.eventEndAt) : TYPE_LABELS[c.type]

/** Choose a published post: upcoming events first, or search everything published. */
function ContentPicker({
  value,
  onChange,
  error,
  disabled,
}: {
  value: AnnouncementContent | null
  onChange: (content: AnnouncementContent | null) => void
  error?: string
  disabled: boolean
}) {
  const [search, setSearch] = useState('')
  const query = useDebouncedValue(search).trim()
  const { data, isPending } = useContents(
    query
      ? { status: 'PUBLISHED', search: query, limit: 6, sortBy: 'updatedAt' }
      : { status: 'PUBLISHED', upcoming: true, limit: 6, sortBy: 'eventStartAt', sortOrder: 'asc' },
  )
  const results = data?.items ?? []

  if (value) {
    const Icon = value.type === 'EVENT' ? CalendarDays : Newspaper
    return (
      <div className="flex items-center gap-4 rounded-xl border border-rygn-blue bg-rygn-blue/5 p-3">
        {value.imageUrl ? (
          <img src={value.imageUrl} alt="" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
        ) : (
          <span className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-white">
            <Icon className="h-6 w-6 text-rygn-blue-dark" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-rygn-navy">{value.title}</p>
          <p className="text-xs text-gray-600">{contentDate(value)}</p>
          {value.status !== 'PUBLISHED' && (
            <p className="mt-1 text-xs font-semibold text-red-700">Not published: the card stays hidden until it is.</p>
          )}
        </div>
        {!disabled && (
          <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
            Change
          </Button>
        )}
      </div>
    )
  }

  return (
    <div>
      <TextInput
        type="search"
        icon={Search}
        size="md"
        placeholder="Search published events and news…"
        aria-label="Search posts"
        maxLength={100}
        value={search}
        disabled={disabled}
        error={error}
        showError={false}
        onChange={(e) => setSearch(e.target.value)}
      />
      <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-gray-500">{query ? 'Results' : 'Upcoming events'}</p>
      {isPending ? (
        <Loader2 className="mx-auto my-6 h-6 w-6 animate-spin text-rygn-blue" aria-label="Loading" />
      ) : results.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-200 px-4 py-6 text-center text-sm text-gray-600">
          {query ? 'No published post matches.' : 'No upcoming events are published. Search for any published post above.'}
        </p>
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
          {results.map((c) => {
            const Icon = c.type === 'EVENT' ? CalendarDays : Newspaper
            const item = toAnnouncementContent(c)
            return (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange(item)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-rygn-surface"
                >
                  <Icon className="h-5 w-5 shrink-0 text-rygn-blue-dark" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-rygn-navy">{c.title}</span>
                    <span className="text-xs text-gray-600">{contentDate(item)}</span>
                  </span>
                  <span className="text-sm font-semibold text-rygn-blue-dark">Choose</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  )
}

/**
 * Editor for one homepage announcement, with a live preview of the card.
 * Without `announcement` it creates one, then opens its edit page.
 */
export function AnnouncementForm({ announcement }: { announcement?: Announcement }) {
  const router = useRouter()
  const isEdit = !!announcement
  const canSave = useCan(isEdit ? 'content:update' : 'content:create')
  const canPublish = useCan('content:publish')
  const create = useCreateAnnouncement()
  const update = useUpdateAnnouncement()
  const saving = create.isPending || update.isPending

  const initial = useMemo(() => toValues(announcement), [announcement])
  const [values, setValues] = useState(initial)
  // Picking an event fills in "Until" with the end of the event, unless the user chose a date themselves.
  const [endsTouched, setEndsTouched] = useState(isEdit)
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({})

  const serverErrors = (create.error ?? update.error)?.fieldErrors ?? {}
  const errors = { ...serverErrors, ...clientErrors }
  const changed = JSON.stringify(values) !== JSON.stringify(initial)
  const linked = values.linkType === 'CONTENT' ? values.content : null

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => setValues((v) => ({ ...v, [key]: value }))

  const chooseContent = (content: AnnouncementContent | null) =>
    setValues((v) => {
      const end = content ? eventEndOf(content) : null
      const autoEnd = !endsTouched && end && new Date(end) > new Date() ? toLocalInput(end) : v.ends
      return { ...v, content, ends: endsTouched ? v.ends : autoEnd }
    })

  const preview = toPublicAnnouncement({
    title: orNull(values.title),
    message: orNull(values.message),
    ctaLabel: values.ctaLabel.trim() || DEFAULT_CTA_LABEL,
    linkType: values.linkType,
    url: values.url,
    variant: values.variant,
    endsAt: null,
    content: values.content,
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const found = validate(values)
    setClientErrors(found)
    if (Object.keys(found).length) return

    const input = toInput(values, canPublish, isEdit)
    if (announcement) update.mutate({ id: announcement.id, input })
    else create.mutate(input, { onSuccess: (created) => router.replace(`/dashboard/announcements/${created.id}`) })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <section aria-label="Preview">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Preview: how visitors will see it</p>
        <AnnouncementCard announcement={preview} countdown={eventCountdown(preview.event, Date.now())} preview />
      </section>

      <Section title="Where should the button take visitors?">
        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Button destination">
          {LINK_OPTIONS.map(({ type, label, hint, icon: Icon }) => {
            const selected = values.linkType === type
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={!canSave}
                onClick={() => set('linkType', type)}
                className={cn(
                  'flex items-center gap-3 rounded-xl border p-4 text-left transition disabled:cursor-not-allowed',
                  selected ? 'border-rygn-blue bg-rygn-blue/5 ring-2 ring-rygn-blue/20' : 'border-gray-200 hover:bg-gray-50',
                )}
              >
                <Icon className="h-6 w-6 shrink-0 text-rygn-blue-dark" />
                <span>
                  <span className="block font-semibold text-rygn-navy">{label}</span>
                  <span className="text-xs text-gray-500">{hint}</span>
                </span>
              </button>
            )
          })}
        </div>

        {values.linkType === 'CONTENT' && (
          <ContentPicker value={values.content} onChange={chooseContent} error={errors.contentId} disabled={!canSave} />
        )}
        {values.linkType === 'URL' && (
          <Field label="Link" htmlFor="url" error={errors.url} hint="A full address (https://…) or a page of this site, like /get-involved.">
            <TextInput id="url" placeholder="https://…" value={values.url} maxLength={ANNOUNCEMENT_LIMITS.url} disabled={!canSave} showError={false} error={errors.url} onChange={(e) => set('url', e.target.value)} />
          </Field>
        )}
      </Section>

      <Section title="What should it say?" description={linked ? 'Leave the title or message empty to use the ones from the post.' : undefined}>
        <Field label="Title" htmlFor="title" error={errors.title} hint={<Counter value={values.title} max={ANNOUNCEMENT_LIMITS.title} />}>
          <TextInput
            id="title"
            placeholder={linked?.title ?? 'e.g. Join us at the Women in Nuclear Summit'}
            value={values.title}
            maxLength={ANNOUNCEMENT_LIMITS.title}
            disabled={!canSave}
            showError={false}
            error={errors.title}
            onChange={(e) => set('title', e.target.value)}
          />
        </Field>
        <Field label={linked ? 'Message (optional)' : 'Message'} htmlFor="message" error={errors.message} hint={<Counter value={values.message} max={ANNOUNCEMENT_LIMITS.message} />}>
          <textarea
            id="message"
            rows={2}
            placeholder={linked?.excerpt ?? 'One short sentence: why should visitors care?'}
            className={cn(inputClass(errors.message), 'py-3')}
            value={values.message}
            maxLength={ANNOUNCEMENT_LIMITS.message}
            disabled={!canSave}
            onChange={(e) => set('message', e.target.value)}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Button text" htmlFor="ctaLabel" error={errors.ctaLabel} hint="e.g. View details, Register now">
            <TextInput id="ctaLabel" value={values.ctaLabel} maxLength={ANNOUNCEMENT_LIMITS.ctaLabel} disabled={!canSave} showError={false} error={errors.ctaLabel} onChange={(e) => set('ctaLabel', e.target.value)} />
          </Field>
          <div>
            <p className="mb-2 block text-sm font-semibold text-rygn-navy">Colour</p>
            <div className="flex gap-3" role="radiogroup" aria-label="Colour">
              {VARIANTS.map(({ variant, label, swatch }) => {
                const selected = values.variant === variant
                return (
                  <button
                    key={variant}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!canSave}
                    onClick={() => set('variant', variant)}
                    className={cn(
                      'flex h-12 flex-1 items-center gap-3 rounded-lg border px-4 text-sm font-semibold text-rygn-navy transition',
                      selected ? 'border-rygn-blue ring-2 ring-rygn-blue/20' : 'border-gray-200 hover:bg-gray-50',
                    )}
                  >
                    <span className={cn('h-5 w-5 rounded-full', swatch)} />
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </Section>

      <Section title="When should it show?" description="Rwanda time. It disappears from the homepage by itself at the end.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="From" htmlFor="starts" error={errors.startsAt} hint={values.starts ? undefined : 'Empty: starts now'}>
            <input id="starts" type="datetime-local" className={cn(inputClass(errors.startsAt), 'h-12')} value={values.starts} disabled={!canSave} onChange={(e) => set('starts', e.target.value)} />
          </Field>
          <Field
            label="Until"
            htmlFor="ends"
            error={errors.endsAt}
            hint={values.ends ? (linked?.type === 'EVENT' && !endsTouched ? 'Filled in from the end of the event' : undefined) : 'Empty: until you switch it off'}
          >
            <input
              id="ends"
              type="datetime-local"
              min={values.starts || undefined}
              className={cn(inputClass(errors.endsAt), 'h-12')}
              value={values.ends}
              disabled={!canSave}
              onChange={(e) => {
                setEndsTouched(true)
                set('ends', e.target.value)
              }}
            />
          </Field>
        </div>

        {!isEdit && canPublish && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-rygn-surface p-4">
            <input type="checkbox" className="mt-0.5 h-5 w-5 accent-rygn-green" checked={values.isActive} onChange={(e) => set('isActive', e.target.checked)} />
            <span>
              <span className="block font-semibold text-rygn-navy">Show on the homepage</span>
              <span className="text-sm text-gray-600">Untick to save it without showing it yet.</span>
            </span>
          </label>
        )}
        {!isEdit && !canPublish && canSave && (
          <p className="rounded-xl bg-rygn-surface p-4 text-sm text-gray-600">
            It’s saved switched off. Someone with publishing rights will switch it on.
          </p>
        )}
      </Section>

      {canSave ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" variant="success" disabled={saving || (isEdit && !changed)}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create announcement'}
          </Button>
          {isEdit && changed && !saving && (
            <Button variant="ghost" onClick={() => (setValues(initial), setClientErrors({}))}>
              Discard changes
            </Button>
          )}
        </div>
      ) : (
        <p className="text-sm text-gray-600">You can view this announcement but not change it.</p>
      )}
    </form>
  )
}
