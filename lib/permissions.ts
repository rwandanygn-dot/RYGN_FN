import type { Permission } from '@/store/types'

/** Permissions the Admin role can never lose (rygn_be PROTECTED_ADMIN_PERMISSIONS). */
export const PROTECTED_ADMIN_PERMISSIONS: readonly Permission[] = ['role:manage']

const RESOURCE_LABELS: Record<string, string> = {
  content: 'Content',
  user: 'Users',
  role: 'Roles & permissions',
  audit: 'Audit log',
}

/** Groups permissions by resource ("content:read" → "Content"), keeping the given order. */
export function groupByResource<T extends { key: Permission }>(items: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const resource = item.key.split(':')[0]
    const label = RESOURCE_LABELS[resource] ?? resource
    groups.set(label, [...(groups.get(label) ?? []), item])
  }
  return [...groups]
}
