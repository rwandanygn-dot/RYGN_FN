'use client';

import { useQuery } from '@tanstack/react-query';
import { permissionsApi, type UserOverrides } from '@/lib/api/permissions';
import { ROLE_LABELS } from '@/lib/users';
import type { Permission, UserRole } from '@/store/types';
import { useApiMutation } from './use-api-mutation';
import { useCan } from './use-auth';

export const permissionKeys = {
  all: ['permissions'] as const,
  catalogue: ['permissions', 'catalogue'] as const,
  roles: ['permissions', 'roles'] as const,
  user: (id: string) => ['permissions', 'user', id] as const,
};

/** Every permission with its description (labels for the UI). */
export const usePermissionCatalogue = () =>
  useQuery({ queryKey: permissionKeys.catalogue, queryFn: permissionsApi.list, staleTime: Infinity, enabled: useCan('role:manage') });

export const useRolePermissions = () =>
  useQuery({ queryKey: permissionKeys.roles, queryFn: permissionsApi.roles, enabled: useCan('role:manage') });

export const useUserPermissions = (id: string) =>
  useQuery({ queryKey: permissionKeys.user(id), queryFn: () => permissionsApi.forUser(id), enabled: useCan('role:manage') });

export const useSetRolePermissions = () =>
  useApiMutation({
    mutationFn: ({ role, permissions }: { role: UserRole; permissions: Permission[] }) => permissionsApi.setRole(role, permissions),
    success: (_, { role }) => `${ROLE_LABELS[role]} permissions saved`,
    // A role change affects every user's effective permissions.
    invalidate: [permissionKeys.all],
  });

export const useSetUserPermissions = () =>
  useApiMutation({
    mutationFn: ({ id, overrides }: { id: string; overrides: UserOverrides }) => permissionsApi.setForUser(id, overrides),
    success: () => 'Permissions saved',
    invalidate: [permissionKeys.all],
  });
