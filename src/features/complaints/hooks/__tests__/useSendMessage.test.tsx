import { buildComplaintDetail } from '@/test/fixtures/complaints'
import { apiErrorResponse, routeApi, stubApi } from '@/test/mockFetch'
import { createQueryWrapper, createTestQueryClient } from '@/test/queryClient'

import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useSendMessage } from '../useSendMessage'

const DETAIL_KEY = ['complaints', 'detail', 'cmp_1']

const setup = (answer: () => Response) => {
  routeApi(stubApi(), { '/api/complaints/messages': answer })
  const client = createTestQueryClient()
  client.setQueryData(DETAIL_KEY, buildComplaintDetail())
  const { result } = renderHook(
    () => useSendMessage(buildComplaintDetail({ seenUntil: 'x' })),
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

describe('useSendMessage', () => {
  it('reloads the case after a message went out', async () => {
    const { client, result } = setup(() => new Response(null, { status: 204 }))

    await act(() => result.current.mutateAsync('Olá'))

    expect(isStale(client)).toBe(true)
  })

  it('reloads the case after a refusal too: a closed window may have sent an invitation', async () => {
    const { client, result } = setup(() =>
      apiErrorResponse(409, 'CITIZEN_WINDOW_CLOSED')
    )

    act(() => result.current.mutate('Olá'))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(isStale(client)).toBe(true)
  })
})
