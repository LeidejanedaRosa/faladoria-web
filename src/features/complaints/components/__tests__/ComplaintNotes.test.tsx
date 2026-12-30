import { buildComplaintDetail } from '@/test/fixtures/complaints'
import { CARLA } from '@/test/fixtures/users'
import {
  apiErrorResponse,
  calledPaths,
  jsonResponse,
  routeApi,
  stubApi,
} from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import { focusManager } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useComplaint } from '../../hooks/useComplaint'
import type {
  ComplaintDetail,
  ComplaintViewer,
} from '../../services/complaintsApi'
import { ComplaintTreatment } from '../ComplaintTreatment'

const NOTES = '/api/complaints/notes'
const SHARE = '/api/complaints/share-identity'
const REVOKE = '/api/complaints/revoke-identity-sharing'

const ADMIN: ComplaintViewer = { id: CARLA.id, role: 'admin' }
const MANAGER: ComplaintViewer = { id: 'usr_gil', role: 'manager' }

const CASE = buildComplaintDetail({ status: 'inProgress' })
const SECRET = { ...CASE, isAnonymous: true, identitySharedWithManager: false }

type Handler = () => Response | Promise<Response>

/** The tab inside a drawer that reads the case from its query, as the real one. */
const Drawer = ({ viewer }: { viewer: ComplaintViewer }) => {
  const { data } = useComplaint(CASE.id)
  return data ? <ComplaintTreatment complaint={data} viewer={viewer} /> : null
}

const setUp = ({
  complaint = CASE,
  viewer = ADMIN,
  routes = {},
}: {
  complaint?: ComplaintDetail
  viewer?: ComplaintViewer
  routes?: Record<string, Handler>
} = {}) => {
  const fetchMock = stubApi()
  const state = { complaint: { ...complaint } }
  routeApi(fetchMock, {
    [`/api/complaints/${complaint.id}`]: () => jsonResponse(state.complaint),
    '/api/users': () => jsonResponse([]),
    [NOTES]: () => {
      const body = JSON.parse(String(fetchMock.mock.lastCall?.[1]?.body)) as {
        text: string
      }
      state.complaint.timeline = [
        ...state.complaint.timeline,
        {
          kind: 'internalNote',
          description: body.text,
          occurredAt: '2026-12-30T18:00:00.000Z',
          authorName: 'Carla Dias',
        },
      ]
      return new Response(null, { status: 204 })
    },
    [SHARE]: () => {
      state.complaint.identitySharedWithManager = true
      return new Response(null, { status: 204 })
    },
    [REVOKE]: () => {
      state.complaint.identitySharedWithManager = false
      return new Response(null, { status: 204 })
    },
    ...routes,
  })
  render(<Drawer viewer={viewer} />, { wrapper: createQueryWrapper() })
  return { fetchMock, state }
}

const bodiesSentTo = (fetchMock: ReturnType<typeof stubApi>, path: string) =>
  fetchMock.mock.calls
    .filter(([input]) => new URL(String(input)).pathname === path)
    .map(([, init]) => JSON.parse(String(init?.body)) as unknown)

const noteField = () => screen.findByRole('textbox', { name: 'Nova nota' })

afterEach(() => {
  focusManager.setFocused(undefined)
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('ComplaintNotes', () => {
  describe('reading', () => {
    it("should list the team's notes newest first, and flag the ones the manager reads", async () => {
      setUp({
        complaint: {
          ...CASE,
          timeline: [
            {
              kind: 'statusNote',
              description: 'Encaminhado à regulação.',
              occurredAt: '2026-12-17T19:05:00.000Z',
              authorName: 'Bia Rocha',
            },
            {
              kind: 'citizenMessage',
              description: 'Alguma novidade?',
              occurredAt: '2026-12-18T10:00:00.000Z',
            },
            {
              kind: 'internalNote',
              description: 'Liguei para a UBS.',
              occurredAt: '2026-12-18T13:42:00.000Z',
            },
          ],
        },
      })

      const list = await screen.findByRole('list', {
        name: 'Notas do caso, da mais nova para a mais antiga',
      })
      const [newest, oldest] = within(list).getAllByRole('listitem')
      expect(newest).toHaveTextContent('Conta removida · 18/12, 10:42')
      expect(newest).toHaveTextContent('Liguei para a UBS.')
      expect(newest).not.toHaveTextContent(/o gestor também lê/)
      expect(oldest).toHaveTextContent('Encaminhado à regulação.')
      expect(oldest).toHaveTextContent('o gestor também lê')
      expect(list).not.toHaveTextContent('Alguma novidade?')
    })

    it('should say there is no note yet', async () => {
      setUp()

      expect(await screen.findByText('Nenhuma nota ainda.')).toBeInTheDocument()
    })

    it('should show the manager neither the notes nor the name sharing', async () => {
      setUp({ viewer: MANAGER, complaint: SECRET })

      await screen.findByRole('heading', { name: 'Mudar a situação' })
      expect(
        screen.queryByRole('heading', { name: 'Notas internas' })
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('heading', { name: 'Nome para o gestor' })
      ).not.toBeInTheDocument()
    })
  })

  describe('writing', () => {
    it('should save the note, say so, list it and clear the field', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp()

      await user.type(await noteField(), '  Liguei às 14h.  ')
      await user.click(screen.getByRole('button', { name: 'Salvar nota' }))

      expect(await screen.findByText('Nota salva.')).toBeInTheDocument()
      expect(bodiesSentTo(fetchMock, NOTES)).toEqual([
        { complaintId: CASE.id, text: 'Liguei às 14h.' },
      ])
      expect(
        await screen.findByRole('list', { name: /Notas do caso/ })
      ).toHaveTextContent('Carla Dias')
      expect(await noteField()).toHaveValue('')
    })

    it('should ask for the text, and send nothing, with the field empty', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp()

      await noteField()
      await user.click(screen.getByRole('button', { name: 'Salvar nota' }))

      expect(screen.getByText('Escreva a nota.')).toBeInTheDocument()
      expect(calledPaths(fetchMock)).not.toContain(NOTES)
    })

    it('should drop the last "saved" once the next note is refused', async () => {
      const user = userEvent.setup()
      setUp()

      await user.type(await noteField(), 'Liguei às 14h.')
      await user.click(screen.getByRole('button', { name: 'Salvar nota' }))
      await screen.findByText('Nota salva.')
      await user.click(screen.getByRole('button', { name: 'Salvar nota' }))

      expect(await screen.findByText('Escreva a nota.')).toBeInTheDocument()
      expect(screen.queryByText('Nota salva.')).not.toBeInTheDocument()
    })

    it('should refuse a note over the 2,000 characters the API takes', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp()

      await user.click(await noteField())
      await user.paste('a'.repeat(2001))
      await user.click(screen.getByRole('button', { name: 'Salvar nota' }))

      expect(
        screen.getByText('A nota passa de 2.000 caracteres.')
      ).toBeInTheDocument()
      expect(calledPaths(fetchMock)).not.toContain(NOTES)
    })

    it('should keep what was typed while it saved', async () => {
      const user = userEvent.setup()
      const pending = { answer: (_response: Response) => undefined as void }
      setUp({
        routes: {
          [NOTES]: () =>
            new Promise<Response>(resolve => {
              pending.answer = resolve
            }),
        },
      })

      await user.type(await noteField(), 'Liguei às 14h.')
      await user.click(screen.getByRole('button', { name: 'Salvar nota' }))
      await user.type(await noteField(), ' Volto amanhã.')
      pending.answer(new Response(null, { status: 204 }))

      expect(await screen.findByText('Nota salva.')).toBeInTheDocument()
      expect(await noteField()).toHaveValue('Liguei às 14h. Volto amanhã.')
    })

    it('should explain a failure and keep the text', async () => {
      const user = userEvent.setup()
      setUp({ routes: { [NOTES]: () => apiErrorResponse(500) } })

      await user.type(await noteField(), 'Liguei às 14h.')
      await user.click(screen.getByRole('button', { name: 'Salvar nota' }))

      expect(await screen.findByRole('alert')).toBeInTheDocument()
      expect(await noteField()).toHaveValue('Liguei às 14h.')
    })

    it('should drop the failure once the note is edited', async () => {
      const user = userEvent.setup()
      setUp({ routes: { [NOTES]: () => apiErrorResponse(500) } })

      await user.type(await noteField(), 'Liguei às 14h.')
      await user.click(screen.getByRole('button', { name: 'Salvar nota' }))
      await screen.findByRole('alert')
      await user.type(await noteField(), ' Volto amanhã.')

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe("the person's name for the manager", () => {
    it('should not offer it when the person never asked for secrecy', async () => {
      setUp()

      await screen.findByRole('heading', { name: 'Notas internas' })
      expect(
        screen.queryByRole('heading', { name: 'Nome para o gestor' })
      ).not.toBeInTheDocument()
    })

    it('should send nothing until the person agreed, and point at the box', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp({ complaint: SECRET })

      await user.click(
        await screen.findByRole('button', { name: 'Liberar o nome' })
      )

      const consent = screen.getByRole('checkbox', {
        name: 'A pessoa concordou que o gestor veja o nome dela.',
      })
      expect(consent).toHaveFocus()
      expect(consent).toHaveAccessibleDescription(
        'Marque que a pessoa concordou.'
      )
      expect(calledPaths(fetchMock)).not.toContain(SHARE)
    })

    it('should share it with the consent, and move the focus to the new state', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp({ complaint: SECRET })

      await user.click(
        await screen.findByRole('checkbox', { name: /A pessoa concordou/ })
      )
      await user.click(screen.getByRole('button', { name: 'Liberar o nome' }))

      expect(
        await screen.findByText(
          'O gestor vê o nome da pessoa, com a autorização dela.'
        )
      ).toHaveFocus()
      expect(bodiesSentTo(fetchMock, SHARE)).toEqual([
        { complaintId: CASE.id, consentConfirmed: true },
      ])
    })

    it('should undo it without asking, and move the focus to the new state', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp({
        complaint: { ...SECRET, identitySharedWithManager: true },
      })

      await user.click(
        await screen.findByRole('button', { name: 'Desfazer a liberação' })
      )

      expect(
        await screen.findByText(
          'A pessoa pediu sigilo: o gestor não vê o nome dela.'
        )
      ).toHaveFocus()
      expect(bodiesSentTo(fetchMock, REVOKE)).toEqual([
        { complaintId: CASE.id },
      ])
    })

    it('should explain a change someone else made meanwhile, and show how it is now', async () => {
      const user = userEvent.setup()
      const { state } = setUp({
        complaint: SECRET,
        routes: {
          [SHARE]: () => {
            state.complaint.identitySharedWithManager = true
            return apiErrorResponse(409, 'IDENTITY_SHARING_CONFLICT')
          },
        },
      })

      await user.click(
        await screen.findByRole('checkbox', { name: /A pessoa concordou/ })
      )
      await user.click(screen.getByRole('button', { name: 'Liberar o nome' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        /Outra pessoa mudou isso ao mesmo tempo/
      )
      await waitFor(() =>
        expect(
          screen.getByText(
            'O gestor vê o nome da pessoa, com a autorização dela.'
          )
        ).toHaveFocus()
      )
    })

    it('should leave the focus where it went after a failure, when the case changes later', async () => {
      const user = userEvent.setup()
      const { state } = setUp({
        complaint: SECRET,
        routes: { [SHARE]: () => apiErrorResponse(500) },
      })

      await user.click(
        await screen.findByRole('checkbox', { name: /A pessoa concordou/ })
      )
      await user.click(screen.getByRole('button', { name: 'Liberar o nome' }))
      await screen.findByRole('alert')
      await user.click(await noteField())
      state.complaint.identitySharedWithManager = true
      act(() => {
        focusManager.setFocused(false)
        focusManager.setFocused(true)
      })

      expect(
        await screen.findByRole('button', { name: 'Desfazer a liberação' })
      ).toBeInTheDocument()
      expect(await noteField()).toHaveFocus()
    })
  })
})
