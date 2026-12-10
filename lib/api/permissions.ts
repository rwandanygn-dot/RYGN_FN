import type { Permission, UserRole } from '@/store/types';
import { apiRequest } from './client';

/** One entry of the backend permission catalogue (GET /permissions). */
export interface PermissionInfo {
  id: string;
  key: Permission;
  description: string | null;
}

/** GET/PUT /users/:id/permissions. Effective = (rolePermissions ∪ grants) − denies. */
export interface UserPermissions {
  role: UserRole;
  rolePermissions: Permission[];
  grants: Permission[];
  denies: Permission[];
  effective: Permission[];
}

/** Mirrors rygn_be setUserPermissionsSchema: the full list of personal overrides. */
export interface UserOverrides {
  grants: Permission[];
  denies: Permission[];
}

/** Every call here needs role:manage. */
export const permissionsApi = {
  list: async () => (await apiRequest<{ permissions: PermissionInfo[] }>('/permissions')).data.permissions,

  roles: async () => (await apiRequest<{ roles: Record<UserRole, Permission[]> }>('/permissions/roles')).data.roles,

  /** Replaces the role's full permission list. */
  setRole: async (role: UserRole, permissions: Permission[]) =>
    (await apiRequest<{ permissions: Permission[] }>(`/permissions/roles/${role}`, { method: 'PUT', body: { permissions } })).data
      .permissions,

  forUser: async (id: string) =>
    (await apiRequest<{ permissions: UserPermissions }>(`/users/${id}/permissions`)).data.permissions,

  setForUser: async (id: string, overrides: UserOverrides) =>
    (await apiRequest<{ permissions: UserPermissions }>(`/users/${id}/permissions`, { method: 'PUT', body: overrides })).data
      .permissions,
};
