import {
  buildComplaintDetail,
  buildManagerComplaintDetail,
} from '@/test/fixtures/complaints'
import { ANA, CARLA } from '@/test/fixtures/users'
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
  ComplaintStatus,
  ComplaintViewer,
} from '../../services/complaintsApi'
import { ComplaintTreatment } from '../ComplaintTreatment'

const ROUTES: Record<string, ComplaintStatus> = {
  '/api/complaints/start-progress': 'inProgress',
  '/api/complaints/mark-unresolved': 'unresolved',
  '/api/complaints/resolve': 'resolved',
}
const RESOLVE = '/api/complaints/resolve'
const UNRESOLVED = '/api/complaints/mark-unresolved'

const ADMIN: ComplaintViewer = { id: CARLA.id, role: 'admin' }
const ASSISTANT: ComplaintViewer = { id: ANA.id, role: 'assistant' }
const MANAGER: ComplaintViewer = { id: 'usr_gil', role: 'manager' }

const IN_PROGRESS = buildComplaintDetail({ status: 'inProgress' })

const LEAK_MESSAGE =
  'A mensagem para o quadro público não pode conter o nome da pessoa. Ela é publicada na internet. Coloque esse detalhe na observação interna.'

type Handler = () => Response | Promise<Response>

/** The tab inside a drawer that reads the case from its query, as the real one: after each change
 * the case is fetched again, and the screen follows what the API says now. */
const Drawer = ({ viewer }: { viewer: ComplaintViewer }) => {
  const { data } = useComplaint(IN_PROGRESS.id)
  return data ? <ComplaintTreatment complaint={data} viewer={viewer} /> : null
}

const setUp = ({
  complaint = IN_PROGRESS,
  viewer = ADMIN,
  routes = {},
}: {
  complaint?: ComplaintDetail
  viewer?: ComplaintViewer
  routes?: Record<string, Handler>
} = {}) => {
  const fetchMock = stubApi()
  const state = { complaint: { ...complaint } }
  const moves = Object.fromEntries(
    Object.entries(ROUTES).map(([path, status]) => [
      path,
      () => {
        state.complaint.status = status
        return new Response(null, { status: 204 })
      },
    ])
  )
  routeApi(fetchMock, {
    [`/api/complaints/${complaint.id}`]: () => jsonResponse(state.complaint),
    '/api/users': () => jsonResponse([]),
    ...moves,
    ...routes,
  })
  render(<Drawer viewer={viewer} />, { wrapper: createQueryWrapper() })
  return { fetchMock, state }
}

const bodiesSentTo = (fetchMock: ReturnType<typeof stubApi>, path: string) =>
  fetchMock.mock.calls
    .filter(([input]) => new URL(String(input)).pathname === path)
    .map(([, init]) => JSON.parse(String(init?.body)) as unknown)

const changedPaths = (fetchMock: ReturnType<typeof stubApi>) =>
  calledPaths(fetchMock).filter(path => path in ROUTES)

const messageField = () =>
  screen.getByRole('textbox', { name: 'Mensagem para o quadro público' })

const fillAndSubmit = async (
  user: ReturnType<typeof userEvent.setup>,
  target: RegExp,
  message = 'Consulta marcada na UBS.'
) => {
  await user.click(await screen.findByRole('radio', { name: target }))
  await user.type(messageField(), message)
  await user.click(screen.getByRole('button', { name: 'Mudar a situação' }))
}

/** Another person changes the case: the next fetch, on the window's focus, brings it. */
const reloadAs = async (
  state: { complaint: ComplaintDetail },
  status: ComplaintStatus
) => {
  state.complaint.status = status
  act(() => {
    focusManager.setFocused(false)
    focusManager.setFocused(true)
  })
}

afterEach(() => {
  focusManager.setFocused(undefined)
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('ComplaintStatusChange', () => {
  describe('the choices', () => {
    it('should offer only what the API takes from in progress', async () => {
      setUp()

      expect(
        await screen.findByRole('radio', { name: /^Sem solução/ })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('radio', { name: /^Resolvida/ })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('radio', { name: /^Em andamento/ })
      ).not.toBeInTheDocument()
    })

    it('should not offer "Resolvida" on a case still in review', async () => {
      setUp({ complaint: { ...IN_PROGRESS, status: 'inReview' } })

      expect(
        await screen.findByRole('radio', { name: /^Em andamento/ })
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('radio', { name: /^Resolvida/ })
      ).not.toBeInTheDocument()
    })

    it('should start with no status chosen, and send nothing without one and a message', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp()

      await user.click(
        await screen.findByRole('button', { name: 'Mudar a situação' })
      )

      expect(screen.getByText('Escolha a nova situação.')).toBeInTheDocument()
      expect(screen.getByText('Escreva a mensagem.')).toBeInTheDocument()
      expect(changedPaths(fetchMock)).toEqual([])
    })

    it('should refuse a public message over the 500 characters the API takes', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp()

      await user.click(
        await screen.findByRole('radio', { name: /^Sem solução/ })
      )
      await user.click(messageField())
      await user.paste('a'.repeat(501))
      await user.click(screen.getByRole('button', { name: 'Mudar a situação' }))

      expect(
        screen.getByText('A mensagem passa de 500 caracteres.')
      ).toBeInTheDocument()
      expect(changedPaths(fetchMock)).toEqual([])
    })
  })

  describe('a change that can be undone', () => {
    it('should send it, say what happened, and start the form afresh', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp()

      await fillAndSubmit(user, /^Sem solução/, '  Gestor não respondeu.  ')

      expect(
        await screen.findByText(
          'Situação alterada para Sem solução (ainda). A mensagem já aparece no quadro público.'
        )
      ).toHaveFocus()
      // A blank note is left out: the API stores none.
      expect(bodiesSentTo(fetchMock, UNRESOLVED)).toEqual([
        { complaintId: IN_PROGRESS.id, publicMessage: 'Gestor não respondeu.' },
      ])
      expect(
        await screen.findByText('Sem solução (ainda)', { selector: 'strong' })
      ).toBeInTheDocument()
      expect(messageField()).toHaveValue('')
      expect(
        screen
          .getAllByRole('radio')
          .some(radio => (radio as HTMLInputElement).checked)
      ).toBe(false)
    })

    it('should keep what was typed while it saved', async () => {
      const user = userEvent.setup()
      let answer: (response: Response) => void = () => undefined
      const { state } = setUp({
        routes: {
          [UNRESOLVED]: () =>
            new Promise<Response>(resolve => {
              answer = resolve
            }),
        },
      })

      await fillAndSubmit(user, /^Sem solução/, 'Gestor não respondeu.')
      await user.type(messageField(), ' Ligo amanhã.')
      state.complaint.status = 'unresolved'
      answer(new Response(null, { status: 204 }))

      expect(
        await screen.findByText(/^Situação alterada para Sem solução/)
      ).toBeInTheDocument()
      expect(messageField()).toHaveValue('Gestor não respondeu. Ligo amanhã.')
    })

    it('should send the internal note when there is one', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp()

      await user.click(
        await screen.findByRole('radio', { name: /^Sem solução/ })
      )
      await user.type(messageField(), 'Gestor não respondeu.')
      await user.type(
        screen.getByRole('textbox', {
          name: 'Observação para o gestor (opcional)',
        }),
        'Liguei às 14h.'
      )
      await user.click(screen.getByRole('button', { name: 'Mudar a situação' }))

      await waitFor(() =>
        expect(bodiesSentTo(fetchMock, UNRESOLVED)).toEqual([
          {
            complaintId: IN_PROGRESS.id,
            publicMessage: 'Gestor não respondeu.',
            internalNote: 'Liguei às 14h.',
          },
        ])
      )
    })
  })

  describe('"Resolvida", which cannot be undone', () => {
    it('should ask first, and send nothing on "Voltar"', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp()

      await fillAndSubmit(user, /^Resolvida/)
      const dialog = await screen.findByRole('dialog', {
        name: 'Marcar o caso como resolvido?',
      })
      await user.click(within(dialog).getByRole('button', { name: 'Voltar' }))

      expect(changedPaths(fetchMock)).toEqual([])
      expect(messageField()).toHaveValue('Consulta marcada na UBS.')
    })

    it('should resolve once confirmed, and leave nothing to change', async () => {
      const user = userEvent.setup()
      const { fetchMock } = setUp()

      await fillAndSubmit(user, /^Resolvida/)
      await user.click(
        await screen.findByRole('button', { name: 'Marcar como resolvida' })
      )

      expect(
        await screen.findByText(/^Situação alterada para Resolvida\./)
      ).toHaveFocus()
      expect(bodiesSentTo(fetchMock, RESOLVE)).toEqual([
        {
          complaintId: IN_PROGRESS.id,
          publicMessage: 'Consulta marcada na UBS.',
        },
      ])
      expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    })

    it('should close the question and point at the message when it names the person', async () => {
      const user = userEvent.setup()
      const { state } = setUp({
        routes: {
          [RESOLVE]: () =>
            jsonResponse(
              {
                statusCode: 400,
                code: 'PUBLIC_MESSAGE_REVEALS_IDENTITY',
                message: LEAK_MESSAGE,
              },
              400
            ),
        },
      })

      await fillAndSubmit(user, /^Resolvida/, 'Maria foi atendida.')
      await user.click(
        await screen.findByRole('button', { name: 'Marcar como resolvida' })
      )

      expect(await screen.findByText(LEAK_MESSAGE)).toBeInTheDocument()
      expect(messageField()).toHaveFocus()
      expect(messageField()).toHaveAttribute('aria-invalid', 'true')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(state.complaint.status).toBe('inProgress')
    })
  })

  describe('a refusal that comes back after more typing', () => {
    const LEAK = () =>
      jsonResponse(
        {
          statusCode: 400,
          code: 'PUBLIC_MESSAGE_REVEALS_IDENTITY',
          message: LEAK_MESSAGE,
        },
        400
      )
    const slowly = () => {
      const pending = { answer: (_response: Response) => undefined as void }
      const handler = () =>
        new Promise<Response>(resolve => {
          pending.answer = resolve
        })
      return { pending, handler }
    }

    it('should still mark the message when only the note changed while saving', async () => {
      const user = userEvent.setup()
      const { pending, handler } = slowly()
      setUp({ routes: { [UNRESOLVED]: handler } })

      await fillAndSubmit(user, /^Sem solução/, 'Maria não foi atendida.')
      await user.type(
        screen.getByRole('textbox', {
          name: 'Observação para o gestor (opcional)',
        }),
        'Liguei às 14h.'
      )
      pending.answer(LEAK())

      expect(await screen.findByText(LEAK_MESSAGE)).toBeInTheDocument()
      expect(messageField()).toHaveAttribute('aria-invalid', 'true')
    })

    it('should say it for the whole form when the message itself was rewritten', async () => {
      const user = userEvent.setup()
      const { pending, handler } = slowly()
      setUp({ routes: { [UNRESOLVED]: handler } })

      await fillAndSubmit(user, /^Sem solução/, 'Maria não foi atendida.')
      await user.type(messageField(), ' Ligo amanhã.')
      pending.answer(LEAK())

      expect(await screen.findByRole('alert')).toHaveTextContent(LEAK_MESSAGE)
      expect(messageField()).not.toHaveAttribute('aria-invalid')
      expect(messageField()).toHaveValue('Maria não foi atendida. Ligo amanhã.')
    })
  })

  describe('someone else changed the case', () => {
    it('should say so, and show the case as it is now', async () => {
      const user = userEvent.setup()
      const { state } = setUp({
        routes: {
          [UNRESOLVED]: () => {
            state.complaint.status = 'unresolved'
            return apiErrorResponse(409, 'INVALID_COMPLAINT_TRANSITION')
          },
        },
      })

      await fillAndSubmit(user, /^Sem solução/)

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Outra pessoa já mudou a situação deste caso.'
      )
      expect(
        await screen.findByText('Sem solução (ainda)', { selector: 'strong' })
      ).toBeInTheDocument()
      // What was written stays: it may still be what the person wants to say.
      expect(messageField()).toHaveValue('Consulta marcada na UBS.')
    })

    it('should explain a refusal that comes back with the case resolved, and keep the text to copy', async () => {
      const user = userEvent.setup()
      const { state } = setUp({
        routes: {
          [UNRESOLVED]: () => {
            state.complaint.status = 'resolved'
            return apiErrorResponse(409, 'INVALID_COMPLAINT_TRANSITION')
          },
        },
      })

      await fillAndSubmit(user, /^Sem solução/, 'Gestor não respondeu.')

      expect(
        await screen.findByText(/Outra pessoa já mudou a situação deste caso/)
      ).toHaveFocus()
      expect(screen.getByText('Gestor não respondeu.')).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Mudar a situação' })
      ).not.toBeInTheDocument()
    })

    it('should explain a refusal to an assistant who no longer has the case', async () => {
      const user = userEvent.setup()
      const { state } = setUp({
        viewer: ASSISTANT,
        complaint: {
          ...IN_PROGRESS,
          assignedTo: ANA.id,
          assignedToName: ANA.name,
        },
        routes: {
          [UNRESOLVED]: () => {
            Object.assign(state.complaint, {
              assignedTo: 'usr_luana',
              assignedToName: 'Luana Prado',
            })
            return apiErrorResponse(403, 'COMPLAINT_NOT_ASSIGNED_TO_YOU')
          },
        },
      })

      await fillAndSubmit(user, /^Sem solução/, 'Gestor não respondeu.')

      expect(
        await screen.findByText(/O caso não está mais com você/)
      ).toHaveFocus()
      expect(screen.getByText('Gestor não respondeu.')).toBeInTheDocument()
      expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    })

    it('should not send a status the screen no longer offers', async () => {
      const user = userEvent.setup()
      const { fetchMock, state } = setUp()

      await user.click(
        await screen.findByRole('radio', { name: /^Sem solução/ })
      )
      await user.type(messageField(), 'Gestor não respondeu.')
      await reloadAs(state, 'unresolved')
      await screen.findByRole('radio', { name: /^Em andamento/ })
      await user.click(screen.getByRole('button', { name: 'Mudar a situação' }))

      expect(
        await screen.findByText(/Esta situação não vale mais para o caso/)
      ).toBeInTheDocument()
      expect(changedPaths(fetchMock)).toEqual([])
    })
  })

  describe('who may change it', () => {
    it("should not let an assistant change a colleague's case", async () => {
      setUp({
        viewer: ASSISTANT,
        complaint: {
          ...IN_PROGRESS,
          assignedTo: 'usr_luana',
          assignedToName: 'Luana Prado',
        },
      })

      expect(
        await screen.findByText('Só quem está com o caso muda a situação.')
      ).toBeInTheDocument()
      expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    })

    it('should ask an assistant to take a case nobody has before changing it', async () => {
      setUp({ viewer: ASSISTANT })

      expect(
        await screen.findByText(/Assuma o caso para poder mudar/)
      ).toBeInTheDocument()
      expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    })

    it('should let an assistant change her own case', async () => {
      setUp({
        viewer: ASSISTANT,
        complaint: {
          ...IN_PROGRESS,
          assignedTo: ANA.id,
          assignedToName: ANA.name,
        },
      })

      expect(
        await screen.findByRole('radio', { name: /^Resolvida/ })
      ).toBeInTheDocument()
    })
  })

  describe('for the manager', () => {
    const SECRET = buildManagerComplaintDetail({
      status: 'inProgress',
      publicMessageHandling: 'replacedByStandardText',
    })

    it('should warn on a case in secrecy that the board gets a standard text, not theirs', async () => {
      const user = userEvent.setup()
      setUp({ viewer: MANAGER, complaint: SECRET })

      await user.click(await screen.findByRole('radio', { name: /^Resolvida/ }))

      expect(screen.getByText(/A pessoa pediu sigilo/)).toBeInTheDocument()
      const field = screen.getByRole('textbox', {
        name: 'Mensagem sobre a mudança',
      })
      expect(field).toHaveAccessibleDescription(
        /O quadro público mostra: "Caso resolvido pelo serviço de saúde"/
      )
      expect(
        screen.queryByRole('heading', { name: 'Responsável' })
      ).not.toBeInTheDocument()
    })

    it('should say where the message went once the change is done in secrecy', async () => {
      const user = userEvent.setup()
      setUp({ viewer: MANAGER, complaint: SECRET })

      await user.click(
        await screen.findByRole('radio', { name: /^Sem solução/ })
      )
      await user.type(
        screen.getByRole('textbox', { name: 'Mensagem sobre a mudança' }),
        'Sem retorno da unidade.'
      )
      await user.click(screen.getByRole('button', { name: 'Mudar a situação' }))

      expect(
        await screen.findByText(/a sua mensagem ficou para a equipe/)
      ).toHaveFocus()
    })

    it('should call the message public when the name is visible to them', async () => {
      setUp({
        viewer: MANAGER,
        complaint: { ...SECRET, publicMessageHandling: 'publishedAsWritten' },
      })

      expect(
        await screen.findByRole('textbox', {
          name: 'Mensagem para o quadro público',
        })
      ).toBeInTheDocument()
      expect(
        screen.queryByText(/A pessoa pediu sigilo/)
      ).not.toBeInTheDocument()
    })
  })

  it('should not offer a change on a case still to publish: moderation comes first', async () => {
    setUp({ complaint: { ...IN_PROGRESS, status: 'open' } })

    expect(
      await screen.findByRole('heading', { name: 'Publicar o caso' })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Mudar a situação' })
    ).not.toBeInTheDocument()
  })
})
