'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/brand/button'
import { usePermissionCatalogue, useSetUserPermissions, useUserPermissions } from '@/hooks/use-permissions'
import type { PermissionInfo, UserPermissions } from '@/lib/api/permissions'
import { PROTECTED_ADMIN_PERMISSIONS, groupByResource } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth-store'
import type { Permission } from '@/store/types'

/** Per permission: follow the role, or override it for this one person. */
type Choice = 'role' | 'allow' | 'block'
const CHOICES: { value: Choice; label: string }[] = [
  { value: 'role', label: 'From role' },
  { value: 'allow', label: 'Allow' },
  { value: 'block', label: 'Block' },
]

function initialChoices({ grants, denies }: UserPermissions): Record<string, Choice> {
  return Object.fromEntries([...grants.map((k) => [k, 'allow']), ...denies.map((k) => [k, 'block'])])
}

function Editor({ userId, details, catalogue }: { userId: string; details: UserPermissions; catalogue: PermissionInfo[] }) {
  const mine = useAuthStore((s) => s.user?.permissions ?? [])
  const save = useSetUserPermissions()
  const [choices, setChoices] = useState(() => initialChoices(details))

  const choiceOf = (key: Permission): Choice => choices[key] ?? 'role'
  const keysWith = (choice: Choice) => catalogue.map((p) => p.key).filter((k) => choiceOf(k) === choice)
  const changed = JSON.stringify(choices) !== JSON.stringify(initialChoices(details))

  /** Why a choice is unavailable, mirroring the backend rules. */
  const disabledReason = (key: Permission, choice: Choice) => {
    // A grant already on this user may stay even if you don't hold it (the backend allows that).
    if (choice === 'allow' && !mine.includes(key) && !details.grants.includes(key)) return 'You can only grant permissions you have'
    if (choice === 'block' && details.role === 'ADMIN' && PROTECTED_ADMIN_PERMISSIONS.includes(key)) return 'Administrators always keep this'
  }

  return (
    <div className="space-y-5">
      {groupByResource(catalogue).map(([group, items]) => (
        <div key={group}>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">{group}</p>
          <ul className="space-y-3">
            {items.map(({ key, description }) => {
              const fromRole = details.rolePermissions.includes(key)
              return (
                <li key={key}>
                  <p className="text-sm font-semibold">{description ?? key}</p>
                  <p className="mb-1.5 text-xs text-gray-500">Role default: {fromRole ? 'allowed' : 'not allowed'}</p>
                  <div role="radiogroup" aria-label={description ?? key} className="inline-flex rounded-lg border border-gray-200 p-0.5">
                    {CHOICES.map(({ value, label }) => {
                      const reason = disabledReason(key, value)
                      const selected = choiceOf(key) === value
                      return (
                        <button
                          key={value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          disabled={!!reason}
                          title={reason}
                          onClick={() => setChoices((c) => ({ ...c, [key]: value }))}
                          className={cn(
                            'rounded-md px-3 py-1 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40',
                            selected
                              ? value === 'allow'
                                ? 'bg-rygn-green text-white'
                                : value === 'block'
                                  ? 'bg-red-600 text-white'
                                  : 'bg-rygn-navy text-white'
                              : 'text-gray-600 hover:bg-gray-100',
                          )}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      ))}

      <Button
        className="w-full"
        disabled={!changed || save.isPending}
        onClick={() => save.mutate({ id: userId, overrides: { grants: keysWith('allow'), denies: keysWith('block') } })}
      >
        {save.isPending ? 'Saving…' : 'Save permissions'}
      </Button>
    </div>
  )
}

/** Personal permission overrides for one user (needs role:manage). */
export function UserPermissionsPanel({ userId }: { userId: string }) {
  const details = useUserPermissions(userId)
  const catalogue = usePermissionCatalogue()

  return (
    <section className="border-t border-gray-200 pt-6">
      <h3 className="font-semibold">Permissions</h3>
      <p className="mb-4 mt-1 text-sm text-gray-600">Give or take away individual permissions for this person only.</p>
      {details.error || catalogue.error ? (
        <p className="text-sm text-red-600">{(details.error ?? catalogue.error)!.message}</p>
      ) : details.data && catalogue.data ? (
        // Re-mount after each save so the choices restart from what the server stored.
        <Editor key={JSON.stringify(details.data)} userId={userId} details={details.data} catalogue={catalogue.data} />
      ) : (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-rygn-blue" aria-label="Loading permissions" />
      )}
    </section>
  )
}
