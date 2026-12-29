import { VARGINHA } from '@/test/fixtures/serviceAreas'
import {
  jsonResponse,
  requestedUrl,
  stubApi,
  TEST_API_URL,
} from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useServiceAreas } from '../useServiceAreas'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('useServiceAreas', () => {
  it('reads the cities in the status asked for', async () => {
    const fetchMock = stubApi()
    fetchMock.mockResolvedValue(jsonResponse({ serviceAreas: [VARGINHA] }))

    const { result } = renderHook(() => useServiceAreas('active'), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() => expect(result.current.data).toEqual([VARGINHA]))
    expect(requestedUrl(fetchMock)).toBe(
      `${TEST_API_URL}/api/service-areas?status=active`
    )
  })

  it('asks nothing for a caller who may not read the list', async () => {
    const fetchMock = stubApi()

    renderHook(() => useServiceAreas('active', false), {
      wrapper: createQueryWrapper(),
    })

    await new Promise(resolve => setTimeout(resolve, 50))
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
