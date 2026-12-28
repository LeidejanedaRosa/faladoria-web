import { buildComplaintDetail } from '@/test/fixtures/complaints'
import {
  calledPaths,
  deferredResponse,
  jsonResponse,
  routeApi,
  stubApi,
} from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { ComplaintDetail } from '../../services/complaintsApi'
import { ComplaintConversation } from '../ComplaintConversation'

const READ = '/api/complaints/read'
const MESSAGES = '/api/complaints/messages'
const INVITE = '/api/complaints/invite'
const SEEN_UNTIL = '2026-12-21T13:40:00.000Z'

const complaint = (overrides: Partial<ComplaintDetail> = {}) =>
  buildComplaintDetail({
    seenUntil: SEEN_UNTIL,
    // Far ahead: the window must stay open whatever day the suite runs.
    citizenMessaging: {
      freeTextWindowClosesAt: '2999-01-01T00:00:00.000Z',
      hasPendingInvite: false,
    },
    timeline: [
      {
        kind: 'outboundMessage',
        description: 'Recebemos sua reclamação.',
        occurredAt: '2026-12-18T12:30:00.000Z',
        authorName: 'Ana Souza',
      },
    ],
    ...overrides,
  })

const show = (
  routes: Record<string, () => Response | Promise<Response>>,
  detail = complaint(),
  isShown = true
) => {
  const fetchMock = stubApi()
  routeApi(fetchMock, routes)
  render(<ComplaintConversation complaint={detail} isShown={isShown} />, {
    wrapper: createQueryWrapper(),
  })
  return fetchMock
}

const bodySentTo = (fetchMock: ReturnType<typeof stubApi>, path: string) => {
  const call = fetchMock.mock.calls.find(
    ([input]) => new URL(String(input)).pathname === path
  )
  return JSON.parse(String(call?.[1]?.body))
}

/** A request that should not happen would leave a moment after render: give it that moment. */
const settle = () => new Promise(resolve => setTimeout(resolve, 50))

const write = async (text: string) => {
  await userEvent.type(
    screen.getByRole('textbox', { name: 'Escreva para quem reclamou' }),
    text
  )
  await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))
}

let scrollIntoView: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView')
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('ComplaintConversation', () => {
  it('shows who wrote each message, the complaint first', () => {
    show({})

    const items = within(
      screen.getByRole('list', { name: 'Mensagens' })
    ).getAllByRole('listitem')
    expect(items.map(item => item.textContent)).toEqual([
      expect.stringMatching(
        /^Maria Aparecida · .*meu filho precisa de pediatra$/
      ),
      expect.stringMatching(/^Ana Souza · .*Recebemos sua reclamação\.$/),
    ])
  })

  it('brings the latest message into view once the tab is on screen', () => {
    show({})

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'end' })
  })

  describe('marking as read', () => {
    it('marks what this screen showed as read, once it is on screen', async () => {
      const fetchMock = show(
        { [READ]: () => new Response(null, { status: 204 }) },
        complaint({ isUnread: true })
      )

      await waitFor(() => expect(calledPaths(fetchMock)).toEqual([READ]))
      expect(bodySentTo(fetchMock, READ)).toEqual({
        complaintId: 'cmp_1',
        seenUntil: SEEN_UNTIL,
      })
    })

    it('waits while the tab is hidden', async () => {
      const fetchMock = show({}, complaint({ isUnread: true }), false)
      await settle()

      expect(calledPaths(fetchMock)).toEqual([])
      expect(scrollIntoView).not.toHaveBeenCalled()
    })

    it('calls nothing for a case already read', async () => {
      const fetchMock = show({}, complaint({ isUnread: false }))
      await settle()

      expect(calledPaths(fetchMock)).toEqual([])
    })
  })

  describe('sending', () => {
    it('sends the text with what the screen showed, then clears the field', async () => {
      const fetchMock = show({
        [MESSAGES]: () => new Response(null, { status: 204 }),
      })

      await write('Vamos cobrar hoje.')

      expect(
        await screen.findByText('Mensagem enviada pelo WhatsApp.')
      ).toBeInTheDocument()
      expect(bodySentTo(fetchMock, MESSAGES)).toEqual({
        complaintId: 'cmp_1',
        text: 'Vamos cobrar hoje.',
        seenUntil: SEEN_UNTIL,
      })
      expect(screen.getByRole('textbox')).toHaveValue('')
    })

    it('keeps what was written while the message was on its way', async () => {
      const sending = deferredResponse()
      show({ [MESSAGES]: () => sending.promise })

      await write('Vamos cobrar hoje.')
      await userEvent.type(screen.getByRole('textbox'), ' E amanhã')
      sending.release(new Response(null, { status: 204 }))

      expect(
        await screen.findByText('Mensagem enviada pelo WhatsApp.')
      ).toBeInTheDocument()
      expect(screen.getByRole('textbox')).toHaveValue(
        'Vamos cobrar hoje. E amanhã'
      )
    })

    it('says not to send again when the message is out but not on the timeline yet (202)', async () => {
      show({
        [MESSAGES]: () => jsonResponse({ timelineRecord: 'pending' }, 202),
      })

      await write('Vamos cobrar hoje.')

      expect(await screen.findByRole('status')).toHaveTextContent(
        /aparece na conversa em alguns minutos: não envie de novo/
      )
    })

    it('keeps the text and tells what happened when the window closed (409)', async () => {
      show({
        [MESSAGES]: () =>
          jsonResponse(
            {
              statusCode: 409,
              code: 'CITIZEN_WINDOW_CLOSED',
              message: 'Enviamos um convite para a pessoa retomar a conversa.',
            },
            409
          ),
      })

      await write('Vamos cobrar hoje.')

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Sua mensagem não foi enviada. Enviamos um convite para a pessoa retomar a conversa.'
      )
      expect(screen.getByRole('status')).toHaveTextContent('')
      expect(screen.getByRole('textbox')).toHaveValue('Vamos cobrar hoje.')
    })
  })

  describe('inviting', () => {
    const closed = complaint({
      citizenMessaging: {
        freeTextWindowClosesAt: '2000-01-01T00:00:00.000Z',
        hasPendingInvite: false,
      },
    })
    const invite = () =>
      userEvent.click(screen.getByRole('button', { name: 'Enviar convite' }))

    it('invites with what the screen showed, says so to screen readers and keeps the focus in the reply area', async () => {
      const fetchMock = show(
        { [INVITE]: () => new Response(null, { status: 204 }) },
        closed
      )

      await invite()

      const status = await screen.findByText('Convite enviado pelo WhatsApp.')
      expect(status).toHaveClass('sr-only')
      expect(bodySentTo(fetchMock, INVITE)).toEqual({
        complaintId: 'cmp_1',
        seenUntil: SEEN_UNTIL,
      })
      expect(document.activeElement).toBe(
        screen.getByRole('status').parentElement
      )
    })

    it('shows the 202 on screen: not to invite again', async () => {
      show(
        { [INVITE]: () => jsonResponse({ timelineRecord: 'pending' }, 202) },
        closed
      )

      await invite()

      const status = await screen.findByRole('status')
      await waitFor(() => expect(status).toHaveTextContent(/não envie de novo/))
      expect(status).not.toHaveClass('sr-only')
    })

    it('says an invitation was already out, with the focus kept in the reply area', async () => {
      show(
        {
          [INVITE]: () =>
            jsonResponse(
              { statusCode: 409, code: 'ALREADY_INVITED', message: 'x' },
              409
            ),
        },
        closed
      )

      await invite()

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Já há um convite esperando a resposta da pessoa.'
      )
      expect(document.activeElement).toBe(
        screen.getByRole('status').parentElement
      )
    })
  })
})
