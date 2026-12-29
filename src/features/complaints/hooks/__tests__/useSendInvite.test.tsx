import { buildComplaintDetail } from '@/test/fixtures/complaints'
import { apiErrorResponse, routeApi, stubApi } from '@/test/mockFetch'
import { createQueryWrapper, createTestQueryClient } from '@/test/queryClient'

import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useSendInvite } from '../useSendInvite'

const DETAIL_KEY = ['complaints', 'detail', 'cmp_1']

const setup = (answer: () => Response) => {
  routeApi(stubApi(), { '/api/complaints/invite': answer })
  const client = createTestQueryClient()
  client.setQueryData(DETAIL_KEY, buildComplaintDetail())
  const { result } = renderHook(
    () => useSendInvite(buildComplaintDetail({ seenUntil: 'x' })),
    { wrapper: createQueryWrapper(client) }
  )
  return { client, result }
}

const isStale = (client: ReturnType<typeof createTestQueryClient>) =>
  client.getQueryState(DETAIL_KEY)?.isInvalidated

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('useSendInvite', () => {
  it('reloads the case once the invitation went out', async () => {
    const { client, result } = setup(() => new Response(null, { status: 204 }))

    await act(() => result.current.mutateAsync())

    expect(isStale(client)).toBe(true)
  })

  it('reloads after a refusal too: the screen was out of date', async () => {
    const { client, result } = setup(() =>
      apiErrorResponse(409, 'ALREADY_INVITED')
    )

    act(() => result.current.mutate())

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(isStale(client)).toBe(true)
  })
})
