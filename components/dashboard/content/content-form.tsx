'use client'

import { useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarDays, FileText, ImageIcon, Newspaper, Upload, Video, X } from 'lucide-react'
import { Button } from '@/components/brand/button'
import { Field, TextInput } from '@/components/brand/form'
import { editHref } from '@/components/dashboard/posts-table'
import { Markdown } from '@/components/news/markdown'
import { useCan } from '@/hooks/use-auth'
import { useContentCategories, useCreateContent, useUpdateContent } from '@/hooks/use-contents'
import {
  ACCEPTED_FILE_TYPES,
  CONTENT_LIMITS,
  type Content,
  type ContentInput,
  type ContentType,
  type FileChange,
} from '@/lib/api/contents'
import { TYPE_LABELS, fromLocalInput, toLocalInput } from '@/lib/contents'
import { cn } from '@/lib/utils'

interface FormValues {
  type: ContentType
  title: string
  slug: string
  category: string
  excerpt: string
  body: string
  /** <input type="datetime-local"> values, Kigali time. */
  eventStart: string
  eventEnd: string
  location: string
  registrationUrl: string
}

const toValues = (content: Content | undefined, type: ContentType): FormValues => ({
  type: content?.type ?? type,
  title: content?.title ?? '',
  slug: content?.slug ?? '',
  category: content?.category ?? '',
  excerpt: content?.excerpt ?? '',
  body: content?.body ?? '',
  eventStart: toLocalInput(content?.eventStartAt ?? null),
  eventEnd: toLocalInput(content?.eventEndAt ?? null),
  location: content?.location ?? '',
  registrationUrl: content?.registrationUrl ?? '',
})

const orNull = (value: string) => value.trim() || null

function toInput(values: FormValues, isEdit: boolean): ContentInput {
  const isEvent = values.type === 'EVENT'
  return {
    type: values.type,
    title: values.title.trim(),
    ...(isEdit && values.slug.trim() && { slug: values.slug.trim() }),
    category: orNull(values.category),
    excerpt: orNull(values.excerpt),
    body: orNull(values.body),
    eventStartAt: isEvent ? fromLocalInput(values.eventStart) : null,
    eventEndAt: isEvent ? fromLocalInput(values.eventEnd) : null,
    location: isEvent ? orNull(values.location) : null,
    registrationUrl: isEvent ? orNull(values.registrationUrl) : null,
  }
}

/** Same rules as the backend, checked before sending so mistakes show up at once. */
function validate(values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!values.title.trim()) errors.title = 'Required'
  if (values.type === 'EVENT') {
    if (!values.eventStart) errors.eventStartAt = 'Required for events'
    else if (values.eventEnd && values.eventEnd < values.eventStart) errors.eventEndAt = 'Cannot be before the start'
    const link = values.registrationUrl.trim()
    if (link && !/^https?:\/\/\S+\.\S+/.test(link)) errors.registrationUrl = 'Use a full web address starting with https://'
  }
  return errors
}

const textareaClass = (error?: string) =>
  cn(
    'w-full rounded-lg border bg-white px-4 py-3 text-sm text-rygn-navy outline-none transition-colors placeholder:text-gray-500 focus:ring-2 disabled:opacity-60',
    error ? 'border-red-400 focus:ring-red-100' : 'border-gray-200 focus:border-rygn-blue focus:ring-rygn-blue/20',
  )

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span className={cn(value.length > max ? 'text-red-600' : 'text-gray-500')}>
      {value.length}/{max}
    </span>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6">
      <h2 className="font-heading mb-5 text-lg font-bold text-rygn-navy">{title}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  )
}

/** Current or newly chosen file, with replace / remove. */
function FilePicker({ current, change, onChange, disabled }: { current: Content['file']; change: FileChange; onChange: (f: FileChange) => void; disabled: boolean }) {
  const inputId = useId()
  const preview = useMemo(() => (change ? URL.createObjectURL(change) : null), [change])
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])

  const shown = change === undefined ? current : change ? { url: preview!, mimeType: change.type } : null
  const kind = shown?.mimeType.startsWith('image/') ? 'image' : shown?.mimeType.startsWith('video/') ? 'video' : 'document'

  return (
    <div>
      {shown ? (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          {kind === 'image' ? (
            // Plain <img>: a local blob preview or the stored Cloudinary URL.
            <img src={shown.url} alt="Cover preview" className="aspect-[16/9] w-full object-cover" />
          ) : kind === 'video' ? (
            <video src={shown.url} controls className="aspect-[16/9] w-full bg-black" />
          ) : (
            <a href={shown.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-4 font-semibold text-rygn-blue-dark hover:underline">
              <FileText className="h-5 w-5" /> {change ? change.name : 'Open the PDF'}
            </a>
          )}
          <div className="flex items-center justify-between gap-2 border-t border-gray-200 bg-rygn-surface px-4 py-2 text-xs text-gray-600">
            <span className="truncate">{change ? `New: ${change.name}` : 'Current file'}</span>
            {!disabled && (
              <div className="flex gap-1">
                <label htmlFor={inputId} className="cursor-pointer rounded-md px-2 py-1 font-semibold text-rygn-navy hover:bg-white">
                  Replace
                </label>
                <button type="button" className="rounded-md px-2 py-1 font-semibold text-red-700 hover:bg-red-50" onClick={() => onChange(current && change ? undefined : null)}>
                  {current && change ? 'Undo' : 'Remove'}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          className={cn(
            'flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-200 px-4 py-8 text-center text-sm text-gray-600',
            disabled ? 'opacity-60' : 'cursor-pointer hover:border-rygn-blue hover:bg-rygn-blue/5',
          )}
        >
          <Upload className="h-6 w-6 text-rygn-blue-dark" />
          <span className="font-semibold text-rygn-navy">Choose a cover image</span>
          <span className="flex items-center gap-3 text-xs">
            <ImageIcon className="h-4 w-4" /> JPG, PNG, WebP, GIF <Video className="h-4 w-4" /> MP4 <FileText className="h-4 w-4" /> PDF
          </span>
          {change === null && current && (
            <button type="button" className="text-xs font-semibold text-rygn-blue-dark hover:underline" onClick={(e) => (e.preventDefault(), onChange(undefined))}>
              Undo remove
            </button>
          )}
        </label>
      )}
      <input
        id={inputId}
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onChange(file)
          e.target.value = '' // lets the same file be chosen again after "Remove"
        }}
      />
      <p className="mt-2 text-xs text-gray-500">Images are converted to WebP (max 1920px) when saved. The image is shown on cards and at the top of the story.</p>
    </div>
  )
}

/**
 * Editor for one news item or event. Without `content` it creates a draft, then opens the edit page.
 * Everything is read-only for people without the right permission.
 */
export function ContentForm({ content, defaultType = 'NEWS' }: { content?: Content; defaultType?: ContentType }) {
  const router = useRouter()
  const isEdit = !!content
  const canSave = useCan(isEdit ? 'content:update' : 'content:create')
  const create = useCreateContent()
  const update = useUpdateContent()
  const saving = create.isPending || update.isPending

  const initial = useMemo(() => toValues(content, defaultType), [content, defaultType])
  const [values, setValues] = useState(initial)
  const [file, setFile] = useState<FileChange>(undefined)
  const [tab, setTab] = useState<'write' | 'preview'>('write')
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({})

  const categories = useContentCategories().data ?? []
  const categoryListId = useId()

  const serverErrors = (create.error ?? update.error)?.fieldErrors ?? {}
  const errors = { ...serverErrors, ...clientErrors }
  const changed = file !== undefined || JSON.stringify(values) !== JSON.stringify(initial)
  const isEvent = values.type === 'EVENT'

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => setValues((v) => ({ ...v, [key]: value }))

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const found = validate(values)
    setClientErrors(found)
    if (Object.keys(found).length) return

    const input = toInput(values, isEdit)
    if (content) {
      update.mutate({ id: content.id, input, file }, { onSuccess: () => setFile(undefined) })
    } else {
      create.mutate({ input, file: file ?? undefined }, { onSuccess: (created) => router.replace(editHref(created.id)) })
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <Section title="What are you posting?">
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Type">
          {(['NEWS', 'EVENT'] as const).map((type) => {
            const Icon = type === 'NEWS' ? Newspaper : CalendarDays
            const selected = values.type === type
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={!canSave}
                onClick={() => set('type', type)}
                className={cn(
                  'flex items-center gap-3 rounded-xl border p-4 text-left transition disabled:cursor-not-allowed',
                  selected ? 'border-rygn-blue bg-rygn-blue/5 ring-2 ring-rygn-blue/20' : 'border-gray-200 hover:bg-gray-50',
                )}
              >
                <Icon className="h-6 w-6 text-rygn-blue-dark" />
                <span>
                  <span className="block font-semibold text-rygn-navy">{TYPE_LABELS[type]}</span>
                  <span className="text-xs text-gray-500">{type === 'NEWS' ? 'Something that happened' : 'Something with a date and place'}</span>
                </span>
              </button>
            )
          })}
        </div>

        <Field label="Title" htmlFor="title" error={errors.title}>
          <TextInput id="title" value={values.title} maxLength={CONTENT_LIMITS.title} disabled={!canSave} showError={false} error={errors.title} onChange={(e) => set('title', e.target.value)} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category" htmlFor="category" error={errors.category} hint="Shown as a badge. Pick an existing one to keep them consistent.">
            <TextInput
              id="category"
              list={categoryListId}
              placeholder="e.g. Summit, Campaign"
              value={values.category}
              maxLength={CONTENT_LIMITS.category}
              disabled={!canSave}
              showError={false}
              error={errors.category}
              onChange={(e) => set('category', e.target.value)}
            />
            <datalist id={categoryListId}>
              {categories.map((c) => (
                <option key={c.name} value={c.name} />
              ))}
            </datalist>
          </Field>
          {isEdit && (
            <Field label="Web address" htmlFor="slug" error={errors.slug} hint={`rygn.org/news/${values.slug || '…'}`}>
              <TextInput id="slug" value={values.slug} disabled={!canSave} showError={false} error={errors.slug} onChange={(e) => set('slug', e.target.value.toLowerCase())} />
            </Field>
          )}
        </div>

        <Field label="Summary" htmlFor="excerpt" error={errors.excerpt} hint={<Counter value={values.excerpt} max={CONTENT_LIMITS.excerpt} />}>
          <textarea
            id="excerpt"
            rows={3}
            placeholder="One or two sentences shown on the news cards"
            className={textareaClass(errors.excerpt)}
            value={values.excerpt}
            maxLength={CONTENT_LIMITS.excerpt}
            disabled={!canSave}
            onChange={(e) => set('excerpt', e.target.value)}
          />
        </Field>
      </Section>

      {isEvent && (
        <Section title="When and where">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Starts" htmlFor="eventStart" error={errors.eventStartAt} hint="Rwanda time. Use 00:00 for an all-day event.">
              <input id="eventStart" type="datetime-local" className={cn(textareaClass(errors.eventStartAt), 'h-12 py-0')} value={values.eventStart} disabled={!canSave} onChange={(e) => set('eventStart', e.target.value)} />
            </Field>
            <Field label="Ends (optional)" htmlFor="eventEnd" error={errors.eventEndAt}>
              <input id="eventEnd" type="datetime-local" min={values.eventStart || undefined} className={cn(textareaClass(errors.eventEndAt), 'h-12 py-0')} value={values.eventEnd} disabled={!canSave} onChange={(e) => set('eventEnd', e.target.value)} />
            </Field>
          </div>
          <Field label="Place (optional)" htmlFor="location" error={errors.location}>
            <TextInput id="location" placeholder="e.g. University of Rwanda, Kigali" value={values.location} maxLength={CONTENT_LIMITS.location} disabled={!canSave} showError={false} error={errors.location} onChange={(e) => set('location', e.target.value)} />
          </Field>
          <Field
            label="Registration link (optional)"
            htmlFor="registrationUrl"
            error={errors.registrationUrl}
            hint="Adds a Register button on the event card, the event page and the homepage card, until the event ends."
          >
            <TextInput id="registrationUrl" placeholder="https://forms.gle/…" value={values.registrationUrl} maxLength={CONTENT_LIMITS.registrationUrl} disabled={!canSave} showError={false} error={errors.registrationUrl} onChange={(e) => set('registrationUrl', e.target.value)} />
          </Field>
        </Section>
      )}

      <Section title="Cover">
        <FilePicker current={content?.file ?? null} change={file} onChange={setFile} disabled={!canSave} />
      </Section>

      <Section title="Story">
        <div className="flex gap-1 border-b border-gray-200" role="tablist">
          {(['write', 'preview'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn('-mb-px border-b-2 px-4 py-2 text-sm font-semibold capitalize', tab === t ? 'border-rygn-blue text-rygn-navy' : 'border-transparent text-gray-500 hover:text-rygn-navy')}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === 'write' ? (
          <Field label="Text" htmlFor="body" error={errors.body} hint={<>Markdown: <code>## Heading</code>, <code>- list item</code>, <code>**bold**</code>, <code>[link](https://…)</code>. Leave an empty line between paragraphs.</>}>
            <textarea
              id="body"
              rows={16}
              className={cn(textareaClass(errors.body), 'font-mono')}
              value={values.body}
              maxLength={CONTENT_LIMITS.body}
              disabled={!canSave}
              onChange={(e) => set('body', e.target.value)}
            />
          </Field>
        ) : (
          <div className="min-h-40 rounded-lg border border-gray-200 p-6">
            {values.body.trim() ? <Markdown>{values.body}</Markdown> : <p className="text-sm text-gray-500">Nothing to preview yet.</p>}
          </div>
        )}
      </Section>

      {canSave ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={saving || (isEdit && !changed)}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Save as draft'}
          </Button>
          {isEdit && changed && !saving && (
            <Button variant="ghost" onClick={() => (setValues(initial), setFile(undefined), setClientErrors({}))}>
              Discard changes
            </Button>
          )}
        </div>
      ) : (
        <p className="text-sm text-gray-600">You can view this post but not change it.</p>
      )}
    </form>
  )
}
