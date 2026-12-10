import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Navigation } from '@/components/navigation';
import { Footer } from '@/components/footer';
import { StoryContent } from '@/components/news/story-content';
import { excerptOf, imageOf } from '@/lib/contents';
import { getContentBySlug, getPublishedContents } from '@/lib/public-contents';

interface StoryPageProps {
  params: Promise<{ slug: string }>;
}

// Pages are refreshed from the API at most once a minute; stories published after the build
// are rendered on their first visit (dynamicParams is on by default).
export const revalidate = 60;

export async function generateStaticParams() {
  return (await getPublishedContents()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: StoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const story = await getContentBySlug(slug);

  if (!story) {
    return { title: 'Story Not Found | RYGN' };
  }

  const description = excerptOf(story);
  const image = imageOf(story);
  return {
    title: `${story.title} | RYGN`,
    description,
    openGraph: { title: story.title, description, ...(image && { images: [image] }) },
  };
}

export default async function StoryPage({ params }: StoryPageProps) {
  const { slug } = await params;
  const story = await getContentBySlug(slug);

  if (!story) {
    notFound();
  }

  return (
    <>
      <Navigation />
      <StoryContent story={story} />
      <Footer />
    </>
  );
}
