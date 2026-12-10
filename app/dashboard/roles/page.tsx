'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/brand/button'
import { PageHeader } from '@/components/dashboard/page-header'
import { Panel } from '@/components/dashboard/panel'
import { useCan } from '@/hooks/use-auth'
import { usePermissionCatalogue, useRolePermissions, useSetRolePermissions } from '@/hooks/use-permissions'
import type { PermissionInfo } from '@/lib/api/permissions'
import { PROTECTED_ADMIN_PERMISSIONS, groupByResource } from '@/lib/permissions'
import { ROLE_LABELS, USER_ROLES } from '@/lib/users'
import type { Permission, UserRole } from '@/store/types'

const DESCRIPTION = 'Choose what each role can do. Changes apply to everyone with that role on their next action.'

/** One role's checklist; re-mounted after each save so it starts from the stored list. */
function RoleCard({ role, granted, catalogue }: { role: UserRole; granted: Permission[]; catalogue: PermissionInfo[] }) {
  const save = useSetRolePermissions()
  const [selected, setSelected] = useState(() => new Set(granted))
  const changed = selected.size !== granted.length || granted.some((k) => !selected.has(k))
  const locked = (key: Permission) => role === 'ADMIN' && PROTECTED_ADMIN_PERMISSIONS.includes(key)

  const toggle = (key: Permission) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (!next.delete(key)) next.add(key)
      return next
    })

  return (
    <Panel title={ROLE_LABELS[role]}>
      <div className="space-y-5">
        {groupByResource(catalogue).map(([group, items]) => (
          <fieldset key={group}>
            <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">{group}</legend>
            <ul className="space-y-2">
              {items.map(({ key, description }) => (
                <li key={key}>
                  <label className="flex cursor-pointer items-start gap-3 text-sm has-[:disabled]:cursor-not-allowed">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 accent-rygn-blue-dark"
                      checked={selected.has(key)}
                      disabled={locked(key)}
                      onChange={() => toggle(key)}
                    />
                    <span>
                      {description ?? key}
                      {locked(key) && <span className="block text-xs text-gray-500">Administrators always keep this</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
      </div>
      <Button
        className="mt-6 w-full"
        disabled={!changed || save.isPending}
        // Keep the catalogue order so the request is stable and readable in the audit log.
        onClick={() => save.mutate({ role, permissions: catalogue.map((p) => p.key).filter((k) => selected.has(k)) })}
      >
        {save.isPending ? 'Saving…' : `Save ${ROLE_LABELS[role]} permissions`}
      </Button>
    </Panel>
  )
}

export default function RolesPage() {
  const canManage = useCan('role:manage')
  const catalogue = usePermissionCatalogue()
  const roles = useRolePermissions()
  const error = catalogue.error ?? roles.error

  return (
    <>
      <PageHeader title="Roles & permissions" description={DESCRIPTION} />
      {!canManage ? (
        <p className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center font-semibold">
          You don’t have permission to manage roles.
        </p>
      ) : error ? (
        <p className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center text-red-600">{error.message}</p>
      ) : catalogue.data && roles.data ? (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {USER_ROLES.map((role) => (
            <RoleCard key={`${role}:${roles.data[role].join()}`} role={role} granted={roles.data[role]} catalogue={catalogue.data} />
          ))}
        </div>
      ) : (
        <Loader2 className="mx-auto mt-16 h-8 w-8 animate-spin text-rygn-blue" aria-label="Loading" />
      )}
    </>
  )
}
