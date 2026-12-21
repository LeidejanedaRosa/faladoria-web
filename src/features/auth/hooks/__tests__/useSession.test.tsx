import { buildSession } from '@/test/fixtures/session'
import { jsonResponse, routeApi, stubApi } from '@/test/mockFetch'
import { createQueryWrapper, createTestQueryClient } from '@/test/queryClient'

import type { Session, SessionUser } from '@features/auth/services/authApi'
import { fireEvent, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useSession } from '../useSession'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('useSession', () => {
  it('returns the signed-in person', async () => {
    const session = buildSession()
    routeApi(stubApi(), {
      '/api/auth/get-session': () => jsonResponse(session),
    })

    const { result } = renderHook(() => useSession(), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.user.email).toBe('ana@faladoria.org')
  })

  it('returns null, as a success, when nobody is signed in', async () => {
    routeApi(stubApi(), { '/api/auth/get-session': () => jsonResponse(null) })

    const { result } = renderHook(() => useSession(), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBeNull()
  })

  describe('on coming back to the tab', () => {
    const CASE_KEY = ['complaints', 'detail', 'cmp_1']

    /** Signed in as Ana with a case in the cache; meanwhile, the session became `next`. */
    const comeBackTo = async (next: Session | null) => {
      let session: Session | null = buildSession()
      const fetchMock = stubApi()
      routeApi(fetchMock, {
        '/api/auth/get-session': () => jsonResponse(session),
      })
      const client = createTestQueryClient()
      // Reads `data` while rendering, as the guard does: the query only reports what was read.
      const { result } = renderHook(() => useSession().data, {
        wrapper: createQueryWrapper(client),
      })
      await waitFor(() => expect(result.current).toEqual(session))
      client.setQueryData(CASE_KEY, { phone: '5535999990000' })

      session = next
      fireEvent(document, new Event('visibilitychange', { bubbles: true }))

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
      await waitFor(() => expect(result.current).toEqual(next))
      return client.getQueryData(CASE_KEY)
    }

    it.each<[string, Partial<SessionUser>]>([
      ['another person signed in', { id: 'usr_bia', name: 'Bia Rocha' }],
      ['the role changed', { role: 'manager' }],
      ['a city was taken away', { assignedCities: [] }],
    ])('drops what the old session loaded when %s', async (_, change) => {
      expect(await comeBackTo(buildSession(change))).toBeUndefined()
    })

    it('drops it when the person signed out in another tab', async () => {
      expect(await comeBackTo(null)).toBeUndefined()
    })

    it('keeps it for the same person with the same access', async () => {
      expect(await comeBackTo(buildSession({ name: 'Ana S.' }))).toEqual({
        phone: '5535999990000',
      })
    })
  })
})
