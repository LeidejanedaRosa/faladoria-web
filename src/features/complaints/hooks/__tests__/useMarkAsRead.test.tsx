import { buildComplaintDetail } from '@/test/fixtures/complaints'
import {
  apiErrorResponse,
  calledPaths,
  routeApi,
  stubApi,
} from '@/test/mockFetch'
import { createQueryWrapper, createTestQueryClient } from '@/test/queryClient'

import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ComplaintDetail } from '../../services/complaintsApi'
import { useMarkAsRead } from '../useMarkAsRead'

const READ = '/api/complaints/read'
const COUNTS_KEY = ['complaints', 'counts']

const setup = (answer: () => Response) => {
  const fetchMock = stubApi()
  routeApi(fetchMock, { [READ]: answer })
  const client = createTestQueryClient()
  client.setQueryData(COUNTS_KEY, { unread: 1 })
  const hook = renderHook(
    ({ complaint, isSeen }: { complaint: ComplaintDetail; isSeen: boolean }) =>
      useMarkAsRead(complaint, isSeen),
    {
      wrapper: createQueryWrapper(client),
      initialProps: {
        complaint: buildComplaintDetail({ isUnread: true }),
        isSeen: false,
      },
    }
  )
  return { fetchMock, client, ...hook }
}

const reads = (fetchMock: ReturnType<typeof stubApi>) =>
  calledPaths(fetchMock).filter(path => path === READ).length

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('useMarkAsRead', () => {
  it('marks only once the news is seen, then refreshes the counts', async () => {
    const { fetchMock, client, rerender } = setup(
      () => new Response(null, { status: 204 })
    )
    expect(reads(fetchMock)).toBe(0)

    rerender({
      complaint: buildComplaintDetail({ isUnread: true }),
      isSeen: true,
    })

    await waitFor(() =>
      expect(client.getQueryState(COUNTS_KEY)?.isInvalidated).toBe(true)
    )
    expect(reads(fetchMock)).toBe(1)
  })

  it('marks again when newer news arrives while the case is on screen', async () => {
    const { fetchMock, rerender } = setup(
      () => new Response(null, { status: 204 })
    )

    rerender({
      complaint: buildComplaintDetail({ isUnread: true, seenUntil: 'a' }),
      isSeen: true,
    })
    await waitFor(() => expect(reads(fetchMock)).toBe(1))
    rerender({
      complaint: buildComplaintDetail({ isUnread: true, seenUntil: 'b' }),
      isSeen: true,
    })

    await waitFor(() => expect(reads(fetchMock)).toBe(2))
  })

  it('leaves the counts alone when marking fails: the case just stays bold', async () => {
    const { fetchMock, client, rerender } = setup(() => apiErrorResponse(500))

    rerender({
      complaint: buildComplaintDetail({ isUnread: true }),
      isSeen: true,
    })

    await waitFor(() => expect(reads(fetchMock)).toBe(1))
    expect(client.getQueryState(COUNTS_KEY)?.isInvalidated).toBe(false)
  })
})
