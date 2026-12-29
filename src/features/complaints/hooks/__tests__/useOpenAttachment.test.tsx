import { jsonResponse, routeApi, stubApi } from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useOpenAttachment } from '../useOpenAttachment'

const ACCESS = '/api/complaints/attachments/access'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('useOpenAttachment', () => {
  it('asks for a fresh link on every opening, naming the case and the file', async () => {
    const fetchMock = stubApi()
    routeApi(fetchMock, {
      [ACCESS]: () =>
        jsonResponse({
          url: 'https://files.test/a.jpg',
          expiresAt: '2026-12-29T12:05:00.000Z',
          mediaType: 'image',
        }),
    })
    const { result } = renderHook(() => useOpenAttachment('cmp_1', 'att_1'), {
      wrapper: createQueryWrapper(),
    })

    const link = await act(() => result.current.mutateAsync())
    await act(() => result.current.mutateAsync())

    expect(link.url).toBe('https://files.test/a.jpg')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const [, init] = fetchMock.mock.calls[0] ?? []
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual({
      complaintId: 'cmp_1',
      attachmentId: 'att_1',
    })
  })
})
