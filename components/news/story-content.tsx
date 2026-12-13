import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, CalendarDays, ExternalLink, FileText, MapPin } from 'lucide-react';
import type { Content } from '@/lib/api/contents';
import { TYPE_LABELS, displayDate, imageOf, registerUrlOf } from '@/lib/contents';
import { Markdown } from './markdown';

interface StoryContentProps {
  story: Content;
}

/** The attached file: a cover image, a video player, or a link to the PDF. */
function Attachment({ story }: StoryContentProps) {
  const image = imageOf(story);
  if (image) {
    return (
      <div className="relative aspect-[16/9] w-full rounded-lg overflow-hidden shadow-lg mb-10">
        <Image
          src={image}
          alt={story.title}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 768px"
          quality={100}
          className="object-cover"
        />
      </div>
    );
  }
  if (story.file?.mimeType.startsWith('video/')) {
    return <video src={story.file.url} controls preload="metadata" className="w-full rounded-lg shadow-lg mb-10" />;
  }
  if (story.file) {
    return (
      <a
        href={story.file.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mb-10 inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-3 font-semibold text-[#1a3a52] hover:bg-gray-50"
      >
        <FileText className="w-5 h-5 text-[#2d9c4a]" /> Open the document (PDF)
      </a>
    );
  }
  return null;
}

export function StoryContent({ story }: StoryContentProps) {
  const isEvent = story.type === 'EVENT';
  const registerUrl = registerUrlOf(story);

  return (
    <article className="py-16 md:py-24 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          href="/news"
          className="inline-flex items-center gap-2 text-[#2d9c4a] font-semibold hover:underline mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to all stories
        </Link>

        <div className="flex flex-wrap items-center gap-3 mb-4">
          <span className="bg-[#2d9c4a] text-white text-xs font-semibold uppercase px-3 py-1 rounded-full">
            {story.category ?? TYPE_LABELS[story.type]}
          </span>
          {isEvent && story.category && (
            <span className="bg-[#1a3a52] text-white text-xs font-semibold uppercase px-3 py-1 rounded-full">Event</span>
          )}
          {!isEvent && (
            <time dateTime={story.publishedAt ?? undefined} className="text-sm text-gray-500 font-semibold uppercase">
              {displayDate(story)}
            </time>
          )}
        </div>

        <h1 className="text-3xl md:text-4xl font-bold text-[#1a3a52] mb-6 leading-tight">
          {story.title}
        </h1>

        {isEvent && (
          <div className="mb-8 flex flex-col gap-3 rounded-lg bg-gray-50 px-5 py-4 text-[#1a3a52] sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8">
            <p className="inline-flex items-center gap-2 font-semibold">
              <CalendarDays className="w-5 h-5 text-[#2d9c4a]" /> {displayDate(story)}
            </p>
            {story.location && (
              <p className="inline-flex items-center gap-2 font-semibold">
                <MapPin className="w-5 h-5 text-[#2d9c4a]" /> {story.location}
              </p>
            )}
            {registerUrl && (
              <a
                href={registerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2d9c4a] px-6 py-3 font-semibold text-white transition-colors hover:bg-[#258a40] sm:ml-auto"
              >
                Register <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            )}
          </div>
        )}

        <Attachment story={story} />

        {story.body && <Markdown>{story.body}</Markdown>}
      </div>
    </article>
  );
}
