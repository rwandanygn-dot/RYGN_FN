import { Navigation } from '@/components/navigation';
import { Footer } from '@/components/footer';
import { BreadcrumbHeader } from '@/components/breadcrumb-header';
import { NewsCard } from '@/components/news/news-card';
import { getPublishedContents, getUpcomingEvents } from '@/lib/public-contents';

// Refresh from the API in the background at most once a minute (same as REVALIDATE_SECONDS).
export const revalidate = 60;

export default async function NewsPage() {
  const [stories, upcoming] = await Promise.all([getPublishedContents(), getUpcomingEvents()]);

  return (
    <>
      <Navigation />
      <BreadcrumbHeader
        title="NEWS & STORIES"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'News', href: '/news' },
        ]}
      />
      {upcoming.length > 0 && (
        <section id="upcoming" className="pt-16 md:pt-24 bg-gray-50 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl md:text-3xl font-bold text-[#1a3a52] mb-8">UPCOMING EVENTS</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {upcoming.map((event) => (
                <NewsCard key={event.id} story={event} />
              ))}
            </div>
          </div>
        </section>
      )}
      <section className="py-16 md:py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-gray-600 text-lg max-w-3xl mb-12 leading-relaxed">
            Follow RYGN&apos;s journey as we empower young leaders, strengthen
            partnerships, and advance Rwanda&apos;s peaceful nuclear future
            through summits, campaigns, and community engagement.
          </p>
          {stories.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {stories.map((story) => (
                <NewsCard key={story.id} story={story} />
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No stories yet. Check back soon.</p>
          )}
        </div>
      </section>
      <Footer />
    </>
  );
}
