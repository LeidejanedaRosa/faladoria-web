import { buildComplaintDetail } from '@/test/fixtures/complaints'
import { jsonResponse, routeApi, stubApi } from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useInviteFlow } from '../useInviteFlow'

const setup = (answer: () => Response) => {
  routeApi(stubApi(), { '/api/complaints/invite': answer })
  const say = vi.fn()
  const hook = renderHook(() => useInviteFlow(buildComplaintDetail(), say), {
    wrapper: createQueryWrapper(),
  })
  return { say, ...hook }
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('useInviteFlow', () => {
  it('clears the last outcome, then tells only screen readers after a 204', async () => {
    const { say, result } = setup(() => new Response(null, { status: 204 }))

    act(() => result.current.onInvite())

    await waitFor(() =>
      expect(say).toHaveBeenLastCalledWith(
        'Convite enviado pelo WhatsApp.',
        true
      )
    )
    expect(say).toHaveBeenNthCalledWith(1, '')
  })

  it('shows the 202 on screen: it has more to say', async () => {
    const { say, result } = setup(() =>
      jsonResponse({ timelineRecord: 'pending' }, 202)
    )

    act(() => result.current.onInvite())

    await waitFor(() =>
      expect(say).toHaveBeenLastCalledWith(
        expect.stringMatching(/não envie de novo/)
      )
    )
  })
})
