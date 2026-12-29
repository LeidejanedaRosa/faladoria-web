import { apiRequest } from '@shared/lib/api'
import type { ListStatus } from '@shared/utils/listStatus'

/** A classification the team gives a complaint when publishing it (docs/API.md, 10). */
export interface Category {
  id: string
  name: string
  addedAt: string
  /** `null` while it is in force. */
  removedAt: string | null
}

export const fetchCategories = (status: ListStatus, signal?: AbortSignal) =>
  apiRequest<{ categories: Category[] }>('/api/complaint-categories', {
    query: { status },
    signal,
  }).then(({ categories }) => categories)

export const createCategory = (name: string) =>
  apiRequest<{ categoryId: string }>('/api/complaint-categories', {
    method: 'POST',
    body: { name },
  })

export const renameCategory = ({
  categoryId,
  name,
}: {
  categoryId: string
  name: string
}) =>
  apiRequest<{ categoryId: string; name: string }>(
    '/api/complaint-categories/rename',
    { method: 'POST', body: { categoryId, name } }
  )

export const removeCategory = (categoryId: string) =>
  apiRequest<{ categoryId: string; removedAt: string }>(
    '/api/complaint-categories/remove',
    { method: 'POST', body: { categoryId } }
  )

export const reactivateCategory = (categoryId: string) =>
  apiRequest<{ categoryId: string }>('/api/complaint-categories/reactivate', {
    method: 'POST',
    body: { categoryId },
  })
