import { HomeAnnouncement } from '@/components/home/home-announcement'
import { getActiveAnnouncement } from '@/lib/public-contents'

/** Homepage card managed in the dashboard (Announcements). Renders nothing when there is none. */
export async function AnnouncementBanner() {
  const announcement = await getActiveAnnouncement()
  return announcement ? <HomeAnnouncement announcement={announcement} /> : null
}
