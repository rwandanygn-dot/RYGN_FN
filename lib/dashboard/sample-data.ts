/**
 * Static sample data for dashboard sections that have no backend yet
 * (signups chart, categories, messages). Users, events and news come from the API.
 */

// ---------- Overview ----------

export const MONTHLY_SIGNUPS = [
  { month: 'Jun', count: 22 },
  { month: 'Jul', count: 31 },
  { month: 'Aug', count: 18 },
  { month: 'Sep', count: 44 },
  { month: 'Oct', count: 35 },
  { month: 'Nov', count: 38 },
]

export const USERS_BY_CATEGORY: { category: string; percent: number }[] = [
  { category: 'Student', percent: 52 },
  { category: 'Young professional', percent: 31 },
  { category: 'Researcher', percent: 11 },
  { category: 'Supporter / alumni', percent: 6 },
]

export const UNREAD_MESSAGES = 3
