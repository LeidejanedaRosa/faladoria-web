import type { Category } from '@features/complaint-categories/services/categoriesApi'

import { buildCategory } from './fixtures/categories'
import { apiErrorResponse, jsonResponse, type stubApi } from './mockFetch'

interface FakeOptions {
  active?: Category[]
  removed?: Category[]
  /** Answers every change with this error code instead of applying it. */
  failChangesWith?: { status: number; code: string }
  /** Holds every change until it resolves: what the screen does while a save is pending. */
  holdChanges?: Promise<unknown>
}

const bodyOf = (init?: RequestInit) =>
  (init?.body ? JSON.parse(String(init.body)) : {}) as Record<string, string>

/**
 * The classification routes, with state: a removal really moves the classification to the
 * removed list, so a test follows the whole flow the way the API would answer it.
 */
export const fakeCategoriesApi = (
  fetchMock: ReturnType<typeof stubApi>,
  { active = [], removed = [], failChangesWith, holdChanges }: FakeOptions = {}
) => {
  // Copies of each item: a rename must not change the fixtures the next test starts from.
  const state = {
    active: active.map(item => ({ ...item })),
    removed: removed.map(item => ({ ...item })),
  }
  const move = (
    id: string,
    from: Category[],
    to: Category[],
    removedAt: string | null
  ) => {
    const index = from.findIndex(item => item.id === id)
    const [item] = from.splice(index, 1)
    to.push({ ...item, removedAt })
  }

  const changes: Record<string, (body: Record<string, string>) => void> = {
    '/api/complaint-categories': ({ name }) =>
      state.active.push(buildCategory({ id: `cat_${name}`, name })),
    '/api/complaint-categories/rename': ({ categoryId, name }) => {
      state.active.find(item => item.id === categoryId)!.name = name
    },
    '/api/complaint-categories/remove': ({ categoryId }) =>
      move(categoryId, state.active, state.removed, '2026-12-29T12:00:00.000Z'),
    '/api/complaint-categories/reactivate': ({ categoryId }) =>
      move(categoryId, state.removed, state.active, null),
  }

  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    if (init?.method === 'POST') {
      await holdChanges
      if (failChangesWith)
        return apiErrorResponse(failChangesWith.status, failChangesWith.code)
      changes[url.pathname](bodyOf(init))
      return jsonResponse({ categoryId: 'cat_1' })
    }
    if (url.pathname === '/api/complaint-categories') {
      const list =
        url.searchParams.get('status') === 'removed'
          ? state.removed
          : state.active
      return jsonResponse({ categories: list })
    }
    throw new Error(`Unexpected call: ${url.pathname}`)
  })

  return state
}
