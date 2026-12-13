import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ExternalLink, MapPin } from 'lucide-react';
import type { Content } from '@/lib/api/contents';
import { FALLBACK_IMAGE, TYPE_LABELS, displayDate, excerptOf, imageOf, registerUrlOf } from '@/lib/contents';

interface NewsCardProps {
  story: Content;
}

export function NewsCard({ story }: NewsCardProps) {
  const badge = story.category ?? TYPE_LABELS[story.type];
  const registerUrl = registerUrlOf(story);

  return (
    <article className="bg-white rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-shadow flex flex-col h-full">
      <div className="relative h-52 w-full">
        <Image
          src={imageOf(story) ?? FALLBACK_IMAGE}
          alt={story.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover"
        />
        <span className="absolute top-4 left-4 bg-[#2d9c4a] text-white text-xs font-semibold uppercase px-3 py-1 rounded-full">
          {badge}
        </span>
        {story.type === 'EVENT' && story.category && (
          <span className="absolute top-4 right-4 bg-[#1a3a52] text-white text-xs font-semibold uppercase px-3 py-1 rounded-full">
            Event
          </span>
        )}
      </div>

      <div className="p-6 flex flex-col flex-1">
        <p className="text-xs text-gray-500 font-semibold uppercase mb-3">
          {displayDate(story)}
        </p>
        <h3 className="text-xl font-bold text-[#1a3a52] mb-3 leading-snug">
          {story.title}
        </h3>
        {story.location && (
          <p className="text-sm text-gray-500 mb-3 inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4" /> {story.location}
          </p>
        )}
        <p className="text-gray-600 text-sm mb-6 leading-relaxed flex-1">
          {excerptOf(story)}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3">
          {registerUrl && (
            <a
              href={registerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-[#2d9c4a] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#258a40]"
            >
              Register <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          )}
          <Link
            href={`/news/${story.slug}`}
            className="text-[#2d9c4a] font-semibold hover:underline inline-flex items-center gap-2"
          >
            Read More <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
