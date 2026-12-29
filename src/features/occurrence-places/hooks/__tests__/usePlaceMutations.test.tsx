import { apiErrorResponse, jsonResponse, stubApi } from '@/test/mockFetch'
import { createQueryWrapper, createTestQueryClient } from '@/test/queryClient'

import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PLACES_QUERY_KEY } from '../useOccurrencePlaces'
import {
  useCreatePlace,
  useReactivatePlace,
  useRemovePlace,
  useUpdatePlace,
} from '../usePlaceMutations'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const setup = () => {
  const client = createTestQueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  return { invalidate, wrapper: createQueryWrapper(client) }
}

const DETAILS = { name: 'UBS Nova', type: 'ubs', neighborhood: '' } as const

describe('place mutations', () => {
  it.each([
    ['adding', useCreatePlace, { ...DETAILS, city: 'Varginha', state: 'MG' }],
    ['editing', useUpdatePlace, { ...DETAILS, occurrencePlaceId: 'p1' }],
    ['removing', useRemovePlace, 'p1'],
    ['reactivating', useReactivatePlace, 'p1'],
  ] as const)(
    'refetch the lists of every city after %s a place',
    async (_action, useAction, input) => {
      stubApi().mockResolvedValue(jsonResponse({ occurrencePlaceId: 'p1' }))
      const { invalidate, wrapper } = setup()
      const { result } = renderHook(() => useAction(), { wrapper })

      await act(() =>
        (result.current.mutateAsync as (input: unknown) => Promise<unknown>)(
          input
        )
      )

      expect(invalidate).toHaveBeenCalledWith({ queryKey: PLACES_QUERY_KEY })
    }
  )

  it('refetches the lists when someone else changed the place meanwhile', async () => {
    stubApi().mockResolvedValue(
      apiErrorResponse(409, 'OCCURRENCE_PLACE_CONCURRENT_CHANGE')
    )
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(useRemovePlace, { wrapper })

    act(() => result.current.mutate('p1'))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: PLACES_QUERY_KEY })
  })

  it('keeps the lists after a refusal that does not make them stale (a repeated name)', async () => {
    stubApi().mockResolvedValue(
      apiErrorResponse(409, 'OCCURRENCE_PLACE_ALREADY_EXISTS')
    )
    const { invalidate, wrapper } = setup()
    const { result } = renderHook(useCreatePlace, { wrapper })

    act(() =>
      result.current.mutate({ ...DETAILS, city: 'Varginha', state: 'MG' })
    )

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(invalidate).not.toHaveBeenCalled()
  })
})
