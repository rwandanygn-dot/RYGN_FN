import { PageHeader } from '@/components/dashboard/page-header'
import {
  OverviewStats,
  PendingApprovals,
  QuickActions,
  RecentPosts,
  SignupsChart,
  UpcomingEvents,
  UsersByCategory,
} from '@/components/dashboard/overview'

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Overview"
        description="What’s happening across RYGN this month."
        actions={
          <span className="rounded-full border border-dashed border-gray-300 px-3 py-1 text-xs font-medium text-gray-600">
            Users, events &amp; news are live · charts are sample data
          </span>
        }
      />

      <OverviewStats />

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <SignupsChart />
        <QuickActions />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <PendingApprovals />
        <UpcomingEvents />
        <UsersByCategory />
      </div>

      <RecentPosts />
    </>
  )
}
