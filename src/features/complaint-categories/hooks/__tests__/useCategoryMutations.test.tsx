import { apiErrorResponse, jsonResponse, stubApi } from '@/test/mockFetch'
import { createQueryWrapper, createTestQueryClient } from '@/test/queryClient'

import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { CATEGORIES_QUERY_KEY } from '../useCategories'
import {
  useCreateCategory,
  useReactivateCategory,
  useRemoveCategory,
  useRenameCategory,
} from '../useCategoryMutations'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const setup = () => {
  const client = createTestQueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  return { invalidate, wrapper: createQueryWrapper(client) }
}

describe('classification mutations', () => {
  it.each([
    ['adding', useCreateCategory, 'Falta de vacina'],
    ['renaming', useRenameCategory, { categoryId: 'c1', name: 'Vacina' }],
    ['removing', useRemoveCategory, 'c1'],
    ['reactivating', useReactivateCategory, 'c1'],
  ] as const)(
    'refetch both lists after %s a classification',
    async (_action, useAction, input) => {
      stubApi().mockResolvedValue(jsonResponse({ categoryId: 'c1' }))
      const { invalidate, wrapper } = setup()
      const { result } = renderHook(() => useAction(), { wrapper })

      await act(() =>
        (result.current.mutateAsync as (input: unknown) => Promise<unknown>)(
          input
        )
      )

      expect(invalidate).toHaveBeenCalledWith({
        queryKey: CATEGORIES_QUERY_KEY,
      })
    }
  )

  it('refetches the lists when someone else changed the classification meanwhile', async () => {
    stubApi().mockResolvedValue(
      apiErrorResponse(409, 'COMPLAINT_CATEGORY_CONCURRENT_CHANGE')
    )
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(useRemoveCategory, { wrapper })

    act(() => result.current.mutate('c1'))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: CATEGORIES_QUERY_KEY })
  })

  it('keeps the lists after a refusal that does not make them stale (a repeated name)', async () => {
    stubApi().mockResolvedValue(
      apiErrorResponse(409, 'COMPLAINT_CATEGORY_ALREADY_EXISTS')
    )
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(useCreateCategory, { wrapper })

    act(() => result.current.mutate('Outros'))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidate).not.toHaveBeenCalled()
  })
})
