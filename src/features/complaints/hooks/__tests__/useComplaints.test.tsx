import { buildComplaint } from '@/test/fixtures/complaints'
import {
  jsonResponse,
  requestedUrl,
  stubApi,
  TEST_API_URL,
} from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useComplaints } from '../useComplaints'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('useComplaints', () => {
  it('asks for every status of the folder in one request', async () => {
    const fetchMock = stubApi()
    fetchMock.mockResolvedValue(jsonResponse({ complaints: [] }))

    const { result } = renderHook(
      () => useComplaints(['resolved', 'unresolved']),
      { wrapper: createQueryWrapper() }
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(requestedUrl(fetchMock)).toBe(
      `${TEST_API_URL}/api/complaints?status=resolved&status=unresolved`
    )
  })

  it('sends the filter with every page, and keeps each filter in its own cache entry', async () => {
    const fetchMock = stubApi()
    fetchMock.mockImplementation(async () => jsonResponse({ complaints: [] }))

    const { result, rerender } = renderHook(
      ({ filter }) => useComplaints(['inReview'], filter),
      {
        wrapper: createQueryWrapper(),
        initialProps: {
          filter: { state: 'MG', city: 'Varginha', assignedTo: 'usr_ana' },
        },
      }
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    rerender({
      filter: { state: 'MG', city: 'Varginha', assignedTo: 'usr_bia' },
    })
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))

    expect(requestedUrl(fetchMock)).toBe(
      `${TEST_API_URL}/api/complaints?status=inReview&state=MG&city=Varginha&assignedTo=usr_ana`
    )
    expect(requestedUrl(fetchMock, 1)).toContain('assignedTo=usr_bia')
  })

  it('follows the cursor for the next page and stops when it is missing', async () => {
    const fetchMock = stubApi()
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          complaints: [buildComplaint({ id: 'a' })],
          nextCursor: 'c2',
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({ complaints: [buildComplaint({ id: 'b' })] })
      )

    const { result } = renderHook(() => useComplaints(['inReview']), {
      wrapper: createQueryWrapper(),
    })
    await waitFor(() => expect(result.current.hasNextPage).toBe(true))

    await act(() => result.current.fetchNextPage())

    await waitFor(() =>
      expect(
        result.current.data?.pages.flatMap(page =>
          page.complaints.map(({ id }) => id)
        )
      ).toEqual(['a', 'b'])
    )
    expect(requestedUrl(fetchMock, 1)).toBe(
      `${TEST_API_URL}/api/complaints?status=inReview&cursor=c2`
    )
    expect(result.current.hasNextPage).toBe(false)
  })

  it('keeps each folder in its own cache entry', async () => {
    const fetchMock = stubApi()
    fetchMock.mockImplementation(async input =>
      jsonResponse({
        complaints: [
          buildComplaint({
            id: new URL(String(input)).searchParams.get('status') ?? '',
          }),
        ],
      })
    )
    const wrapper = createQueryWrapper()

    const review = renderHook(() => useComplaints(['inReview']), { wrapper })
    const progress = renderHook(() => useComplaints(['inProgress']), {
      wrapper,
    })

    await waitFor(() => expect(progress.result.current.isSuccess).toBe(true))
    await waitFor(() => expect(review.result.current.isSuccess).toBe(true))
    expect(review.result.current.data?.pages[0].complaints[0].id).toBe(
      'inReview'
    )
    expect(progress.result.current.data?.pages[0].complaints[0].id).toBe(
      'inProgress'
    )
  })
})
