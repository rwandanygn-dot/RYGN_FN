'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { ApiError } from '@/lib/api/client';
import {
  announcementsApi,
  type Announcement,
  type AnnouncementInput,
  type AnnouncementList,
  type AnnouncementStatus,
} from '@/lib/api/announcements';
import { useApiMutation } from './use-api-mutation';
import { useCan } from './use-auth';

export const announcementKeys = {
  all: ['announcements'] as const,
  list: (params: object) => ['announcements', 'list', params] as const,
  detail: (id: string) => ['announcements', 'detail', id] as const,
  active: ['announcements', 'active'] as const,
};

export function useAnnouncements(params: { page?: number; limit?: number; status?: AnnouncementStatus }) {
  return useQuery<AnnouncementList, ApiError>({
    queryKey: announcementKeys.list(params),
    queryFn: () => announcementsApi.list(params),
    placeholderData: keepPreviousData,
    enabled: useCan('content:read'),
  });
}

export function useAnnouncement(id: string) {
  return useQuery<Announcement, ApiError>({
    queryKey: announcementKeys.detail(id),
    queryFn: () => announcementsApi.get(id),
    enabled: useCan('content:read'),
  });
}

/** What the homepage shows right now (the public endpoint, so it matches exactly). */
export function useActiveAnnouncement() {
  return useQuery({ queryKey: announcementKeys.active, queryFn: announcementsApi.active });
}

const invalidate = [announcementKeys.all];
const LIVE_SOON = 'It shows on the homepage within a minute.';

export const useCreateAnnouncement = () =>
  useApiMutation({
    mutationFn: (input: AnnouncementInput) => announcementsApi.create(input),
    success: (a) => (a.status === 'LIVE' && !a.warning ? `Announcement created. ${LIVE_SOON}` : 'Announcement created'),
    invalidate,
  });

export const useUpdateAnnouncement = () =>
  useApiMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<AnnouncementInput> }) => announcementsApi.update(id, input),
    success: (a, { input }) => {
      if (input.isActive === false) return 'Switched off. It leaves the homepage within a minute.';
      if (input.isActive === true) return a.status === 'LIVE' ? `Switched on. ${LIVE_SOON}` : 'Switched on';
      return 'Changes saved';
    },
    invalidate,
  });

export const useDeleteAnnouncement = () =>
  useApiMutation({
    mutationFn: (id: string) => announcementsApi.remove(id),
    success: () => 'Announcement deleted',
    invalidate,
  });
