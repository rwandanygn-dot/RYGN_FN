'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { ApiError } from '@/lib/api/client';
import {
  contentsApi,
  type Content,
  type ContentInput,
  type ContentList,
  type ContentStatus,
  type ContentType,
  type FileChange,
  type ListContentsParams,
} from '@/lib/api/contents';
import { CONTENT_STATUS_LABELS, TYPE_LABELS } from '@/lib/contents';
import { useApiMutation } from './use-api-mutation';
import { useCan } from './use-auth';

export const contentKeys = {
  all: ['contents'] as const,
  list: (params: ListContentsParams) => ['contents', 'list', params] as const,
  detail: (id: string) => ['contents', 'detail', id] as const,
  stats: ['contents', 'stats'] as const,
  categories: (type?: ContentType) => ['contents', 'categories', type ?? 'all'] as const,
};

/** One page of news/events (every status for staff); keeps the previous page on screen while the next loads. */
export function useContents(params: ListContentsParams) {
  return useQuery<ContentList, ApiError>({
    queryKey: contentKeys.list(params),
    queryFn: () => contentsApi.list(params),
    placeholderData: keepPreviousData,
    enabled: useCan('content:read'),
  });
}

export function useContent(id: string) {
  return useQuery<Content, ApiError>({
    queryKey: contentKeys.detail(id),
    queryFn: () => contentsApi.get(id),
    enabled: useCan('content:read'),
  });
}

export function useContentStats() {
  return useQuery({ queryKey: contentKeys.stats, queryFn: contentsApi.stats, enabled: useCan('content:read') });
}

/** Categories already in use: suggestions in the editor, so the same category is spelt the same way. */
export function useContentCategories(type?: ContentType) {
  return useQuery({ queryKey: contentKeys.categories(type), queryFn: () => contentsApi.categories(type), staleTime: 5 * 60_000 });
}

/** Every change refreshes all content queries (lists, stats, the edited item). */
const invalidate = [contentKeys.all];

export const useCreateContent = () =>
  useApiMutation({
    mutationFn: ({ input, file }: { input: ContentInput; file?: File }) => contentsApi.create(input, file),
    success: (content) => `${TYPE_LABELS[content.type]} saved as a draft`,
    invalidate,
  });

export const useUpdateContent = () =>
  useApiMutation({
    mutationFn: ({ id, input, file }: { id: string; input: Partial<ContentInput>; file?: FileChange }) =>
      contentsApi.update(id, input, file),
    success: () => 'Changes saved',
    invalidate,
  });

const STATUS_MESSAGES: Record<ContentStatus, string> = {
  PUBLISHED: 'Published on the website',
  DRAFT: 'Moved back to drafts (no longer on the website)',
  ARCHIVED: 'Archived (no longer on the website)',
};

export const useSetContentStatus = () =>
  useApiMutation({
    mutationFn: ({ id, status }: { id: string; status: ContentStatus }) => contentsApi.setStatus(id, status),
    success: (_, { status }) => STATUS_MESSAGES[status] ?? CONTENT_STATUS_LABELS[status],
    invalidate,
  });

export const useDeleteContent = () =>
  useApiMutation({
    mutationFn: (id: string) => contentsApi.remove(id),
    success: () => 'Deleted',
    invalidate,
  });
