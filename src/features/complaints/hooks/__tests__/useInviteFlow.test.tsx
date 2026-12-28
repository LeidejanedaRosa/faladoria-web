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
  // The page around the hook: the button that was pressed and the reply area that stays.
  const button = document.createElement('button')
  const replyArea = document.createElement('div')
  replyArea.tabIndex = -1
  document.body.append(button, replyArea)
  hook.result.current.replyRef.current = replyArea
  button.focus()
  return { say, button, replyArea, ...hook }
}

afterEach(() => {
  document.body.replaceChildren()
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

  it('moves the focus to the reply area once the pressed button is gone', async () => {
    const { button, replyArea, result, rerender } = setup(
      () => new Response(null, { status: 204 })
    )

    act(() => result.current.onInvite())
    button.remove()
    await waitFor(() => expect(result.current.invite.isSuccess).toBe(true))
    rerender()

    expect(replyArea).toHaveFocus()
  })

  it('leaves the focus on the button while it is still there', async () => {
    const { button, result, rerender } = setup(() =>
      jsonResponse(
        { statusCode: 503, code: 'INVITE_UNAVAILABLE', message: 'x' },
        503
      )
    )

    act(() => result.current.onInvite())
    await waitFor(() => expect(result.current.invite.isError).toBe(true))
    rerender()

    expect(button).toHaveFocus()
  })
})
