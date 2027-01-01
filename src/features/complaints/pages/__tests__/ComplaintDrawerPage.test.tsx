import {
  buildComplaintDetail,
  buildManagerComplaintDetail,
} from '@/test/fixtures/complaints'
import {
  apiErrorResponse,
  calledPaths,
  jsonResponse,
  routeApi,
  stubApi,
} from '@/test/mockFetch'
import { createQueryWrapper, createTestQueryClient } from '@/test/queryClient'

import { focusManager } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  Link,
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type {
  ComplaintDetail,
  ComplaintViewer,
} from '../../services/complaintsApi'
import { ComplaintDrawerPage } from '../ComplaintDrawerPage'

const DETAIL_PATH = '/api/complaints/cmp_1'

const CurrentPath = () => {
  const { pathname, search } = useLocation()
  return <p data-testid='path'>{pathname + search}</p>
}

const READ_PATH = '/api/complaints/read'

const renderDrawer = (
  answer: () => Response,
  role: ComplaintViewer['role'] = 'assistant'
) => {
  const fetchMock = stubApi()
  routeApi(fetchMock, {
    [DETAIL_PATH]: answer,
    [READ_PATH]: () => new Response(null, { status: 204 }),
  })
  render(
    <MemoryRouter
      initialEntries={['/dashboard/reclamacoes/cmp_1?situacao=em-analise']}
    >
      <CurrentPath />
      <Routes>
        <Route
          path='/dashboard'
          element={<Outlet context={{ user: { id: 'usr_ana', role } }} />}
        >
          <Route index element={null} />
          <Route
            path='reclamacoes/:complaintId'
            element={<ComplaintDrawerPage />}
          />
        </Route>
      </Routes>
    </MemoryRouter>,
    { wrapper: createQueryWrapper() }
  )
  return fetchMock
}

const open = (complaint: ComplaintDetail, role?: ComplaintViewer['role']) =>
  renderDrawer(() => jsonResponse(complaint), role)

/** A request that should not happen would leave a moment after render: give it that moment. */
const settle = () => new Promise(resolve => setTimeout(resolve, 50))

const drawer = (name: string) => screen.findByRole('dialog', { name })

const valueOf = (label: string) =>
  screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent

afterEach(() => {
  focusManager.setFocused(undefined)
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('ComplaintDrawerPage', () => {
  describe('for the team', () => {
    it("shows the person's own words, who they are and who has the case", async () => {
      open(
        buildComplaintDetail({ assignedTo: 'usr_ana', assignedToName: 'Ana' })
      )

      await drawer('Falta de pediatra na UBS')
      expect(
        screen.getByText('“meu filho precisa de pediatra”')
      ).toBeInTheDocument()
      expect(valueOf('Telefone')).toBe('(35) 99999-0000')
      expect(valueOf('Responsável')).toBe('Você')
    })

    it('shows the informed city even after the team corrected it', async () => {
      open(buildComplaintDetail())

      await drawer('Falta de pediatra na UBS')
      expect(valueOf('Cidade informada')).toBe('Alfenas/MG')
      expect(screen.getByText('Varginha/MG')).toBeInTheDocument()
    })

    it('shows what the manager reads once the case is classified', async () => {
      open(buildComplaintDetail())

      const section = await screen.findByRole('region', {
        name: 'O que o gestor vê',
      })
      expect(section).toHaveTextContent(
        'A unidade está sem pediatra há três semanas.'
      )
      expect(section).toHaveTextContent('Falta de profissional')
      expect(section).toHaveTextContent('UBS Jardim Andere')
    })

    it('names an unclassified case by the person, with nothing for the manager yet', async () => {
      open(buildComplaintDetail({ status: 'open', curatedData: undefined }))

      await drawer('Reclamação de Maria Aparecida')
      expect(screen.queryByText('O que o gestor vê')).not.toBeInTheDocument()
    })

    it('names an unclassified case without a contact', async () => {
      open(
        buildComplaintDetail({ curatedData: undefined, contactName: undefined })
      )

      await drawer('Reclamação sem nome')
      expect(screen.getByText(/^Sem nome/)).toBeInTheDocument()
    })

    it('warns that the name must not reach the manager, and still shows the phone', async () => {
      open(buildComplaintDetail({ isAnonymous: true }))

      expect(
        await screen.findByText(/Não cite o nome ao falar com ele/)
      ).toBeInTheDocument()
      expect(valueOf('Telefone')).toBe('(35) 99999-0000')
    })

    it('drops the warning once the person agreed to share the name', async () => {
      open(
        buildComplaintDetail({
          isAnonymous: true,
          identitySharedWithManager: true,
        })
      )

      expect(
        await screen.findByText(/O nome foi liberado ao gestor/)
      ).toBeInTheDocument()
      expect(screen.queryByText(/Não cite o nome/)).not.toBeInTheDocument()
    })

    it('offers "Tratar" on a case nobody handled yet, and still opens on the summary', async () => {
      open(
        buildComplaintDetail({
          status: 'open',
          curatedData: undefined,
          isUnread: false,
        })
      )

      await drawer('Reclamação de Maria Aparecida')
      expect(screen.getByRole('tab', { name: 'Tratar' })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: 'Resumo' })).toHaveAttribute(
        'aria-selected',
        'true'
      )
    })

    it('keeps "Tratar" while the case is in progress: someone has to hold it', async () => {
      open(buildComplaintDetail({ status: 'inReview' }))

      await drawer('Falta de pediatra na UBS')
      expect(screen.getByRole('tab', { name: 'Tratar' })).toBeInTheDocument()
    })

    it('keeps "Tratar" on a resolved case, for the notes and the correction', async () => {
      open(buildComplaintDetail({ status: 'resolved' }))

      await drawer('Falta de pediatra na UBS')
      expect(screen.getByRole('tab', { name: 'Tratar' })).toBeInTheDocument()
    })

    it('has no "Tratar" on a rejected case: it never reached the manager', async () => {
      open(buildComplaintDetail({ status: 'rejected' }))

      await drawer('Falta de pediatra na UBS')
      expect(
        screen.queryByRole('tab', { name: 'Tratar' })
      ).not.toBeInTheDocument()
    })
  })

  describe('for the manager', () => {
    it('shows the published text, and says the name was not released', async () => {
      open(buildManagerComplaintDetail(), 'manager')

      await drawer('Falta de pediatra na UBS')
      expect(
        screen.getByText('A unidade está sem pediatra há três semanas.')
      ).toBeInTheDocument()
      expect(valueOf('Quem reclamou')).toBe('Nome não liberado')
      expect(screen.queryByText('Telefone')).not.toBeInTheDocument()
    })

    it('offers "Tratar" on a case still in progress, to move it on', async () => {
      open(buildManagerComplaintDetail({ status: 'inProgress' }), 'manager')

      await drawer('Falta de pediatra na UBS')
      expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual([
        'Resumo',
        'Tratar',
      ])
    })

    it('has no "Tratar" on a resolved case: there is nothing left to change', async () => {
      open(buildManagerComplaintDetail({ status: 'resolved' }), 'manager')

      await drawer('Falta de pediatra na UBS')
      expect(
        screen.queryByRole('tab', { name: 'Tratar' })
      ).not.toBeInTheDocument()
    })

    it('shows the name when the API sends it', async () => {
      open(
        buildManagerComplaintDetail({ contactName: 'Maria Aparecida' }),
        'manager'
      )

      await drawer('Falta de pediatra na UBS')
      expect(valueOf('Quem reclamou')).toBe('Maria Aparecida')
    })

    it("lists the team's updates, newest first", async () => {
      open(
        buildManagerComplaintDetail({
          timeline: [
            {
              kind: 'statusChange',
              description: 'Reclamação publicada',
              occurredAt: '2026-12-17T20:10:00.000Z',
            },
            {
              kind: 'statusNote',
              description: 'Pedimos prioridade',
              occurredAt: '2026-12-19T13:05:00.000Z',
            },
          ],
        }),
        'manager'
      )

      const updates = await screen.findByRole('region', {
        name: 'Enviado pela equipe Faladoria',
      })
      expect(
        within(updates)
          .getAllByRole('listitem')
          .map(item => item.textContent)
      ).toEqual([
        '19/12, 10:05Pedimos prioridade',
        '17/12, 17:10Reclamação publicada',
      ])
    })
  })

  describe('marking as read', () => {
    it('opens an unread case on its conversation, and marks it read', async () => {
      const fetchMock = open(
        buildComplaintDetail({ isUnread: true, seenUntil: 'até-aqui' })
      )

      await drawer('Falta de pediatra na UBS')
      expect(
        screen.getByRole('tab', { name: 'Conversa Nova' })
      ).toHaveAttribute('aria-selected', 'true')
      await waitFor(() => expect(calledPaths(fetchMock)).toContain(READ_PATH))
    })

    it('opens a read case on its summary, without calling anything else', async () => {
      const fetchMock = open(buildComplaintDetail({ isUnread: false }))

      await drawer('Falta de pediatra na UBS')
      expect(screen.getByRole('tab', { name: 'Resumo' })).toHaveAttribute(
        'aria-selected',
        'true'
      )
      await settle()
      expect(calledPaths(fetchMock)).toEqual([DETAIL_PATH])
    })

    it('marks the case read for a manager as soon as it opens: there is no conversation', async () => {
      const fetchMock = open(
        buildManagerComplaintDetail({ isUnread: true }),
        'manager'
      )

      await drawer('Falta de pediatra na UBS')
      expect(
        screen.queryByRole('tab', { name: /Conversa/ })
      ).not.toBeInTheDocument()
      expect(screen.getByRole('tab', { name: 'Resumo' })).toHaveAttribute(
        'aria-selected',
        'true'
      )
      await waitFor(() => expect(calledPaths(fetchMock)).toContain(READ_PATH))
    })
  })

  it("does not mark the manager's news read while Tratar hides the summary", async () => {
    const user = userEvent.setup()
    const state = {
      complaint: buildManagerComplaintDetail({ status: 'inProgress' }),
    }
    const fetchMock = renderDrawer(
      () => jsonResponse(state.complaint),
      'manager'
    )

    await user.click(await screen.findByRole('tab', { name: 'Tratar' }))
    state.complaint = {
      ...state.complaint,
      isUnread: true,
      seenUntil: 'novidade',
    }
    act(() => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })
    await waitFor(() =>
      expect(
        calledPaths(fetchMock).filter(path => path === DETAIL_PATH).length
      ).toBeGreaterThan(1)
    )
    await settle()
    expect(calledPaths(fetchMock)).not.toContain(READ_PATH)

    await user.click(screen.getByRole('tab', { name: 'Resumo' }))
    await waitFor(() => expect(calledPaths(fetchMock)).toContain(READ_PATH))
  })

  it('starts the next case afresh: a draft never follows to another person', async () => {
    const window = {
      freeTextWindowClosesAt: '2999-01-01T00:00:00.000Z',
      hasPendingInvite: false,
    }
    const first = buildComplaintDetail({
      isUnread: true,
      citizenMessaging: window,
    })
    const second = buildComplaintDetail({
      id: 'cmp_2',
      contactName: 'José R.',
      isUnread: false,
      citizenMessaging: window,
    })
    const fetchMock = stubApi()
    routeApi(fetchMock, {
      [DETAIL_PATH]: () => jsonResponse(first),
      '/api/complaints/cmp_2': () => jsonResponse(second),
      [READ_PATH]: () => new Response(null, { status: 204 }),
    })
    // Already in the cache: no loading screen between the two cases to drop the old one.
    const client = createTestQueryClient()
    client.setQueryData(['complaints', 'detail', 'cmp_2'], second)
    render(
      <MemoryRouter
        initialEntries={['/dashboard/reclamacoes/cmp_1?situacao=em-analise']}
      >
        <Link to='/dashboard/reclamacoes/cmp_2?situacao=em-analise'>
          Outro caso
        </Link>
        <Routes>
          <Route
            path='/dashboard'
            element={
              <Outlet
                context={{ user: { id: 'usr_ana', role: 'assistant' } }}
              />
            }
          >
            <Route
              path='reclamacoes/:complaintId'
              element={<ComplaintDrawerPage />}
            />
          </Route>
        </Routes>
      </MemoryRouter>,
      { wrapper: createQueryWrapper(client) }
    )
    await userEvent.type(
      await screen.findByRole('textbox', {
        name: 'Escreva para quem reclamou',
      }),
      'Maria, vamos ligar para a UBS.'
    )

    await userEvent.click(screen.getByRole('link', { name: 'Outro caso' }))

    expect(screen.getByRole('tab', { name: 'Resumo' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await userEvent.click(screen.getByRole('tab', { name: 'Conversa' }))
    expect(
      screen.getByRole('textbox', { name: 'Escreva para quem reclamou' })
    ).toHaveValue('')
  })

  it('keeps the case and the draft on screen when only the reload fails', async () => {
    const complaint = buildComplaintDetail({
      isUnread: true,
      citizenMessaging: {
        freeTextWindowClosesAt: '2999-01-01T00:00:00.000Z',
        hasPendingInvite: false,
      },
    })
    let detail = () => jsonResponse(complaint)
    const fetchMock = renderDrawer(() => detail())
    routeApi(fetchMock, {
      [DETAIL_PATH]: () => detail(),
      [READ_PATH]: () => new Response(null, { status: 204 }),
      '/api/complaints/messages': () =>
        apiErrorResponse(409, 'CITIZEN_WINDOW_CLOSED'),
    })
    const field = await screen.findByRole('textbox', {
      name: 'Escreva para quem reclamou',
    })
    await userEvent.type(field, 'Maria, vamos ligar para a UBS.')
    detail = () => apiErrorResponse(500)

    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(
      await screen.findByText(/Sua mensagem não foi enviada/)
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        calledPaths(fetchMock).filter(p => p === DETAIL_PATH).length
      ).toBeGreaterThan(1)
    )
    await settle()
    expect(field).toHaveValue('Maria, vamos ligar para a UBS.')
    expect(
      screen.queryByRole('button', { name: 'Tentar de novo' })
    ).not.toBeInTheDocument()
  })

  it('keeps the name of the person out of the browser tab', async () => {
    open(buildComplaintDetail({ curatedData: undefined }))

    await drawer('Reclamação de Maria Aparecida')
    expect(document.title).not.toContain('Maria')
    expect(document.title).toContain('Reclamação')
  })

  it('closes onto the same folder of the list', async () => {
    open(buildComplaintDetail())
    await drawer('Falta de pediatra na UBS')

    await userEvent.click(
      screen.getByRole('button', { name: 'Fechar reclamação' })
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('path')).toHaveTextContent(
      '/dashboard?situacao=em-analise'
    )
  })

  it.each([
    [404, 'COMPLAINT_NOT_FOUND', /Não encontramos esta reclamação/],
    [403, 'COMPLAINT_OUT_OF_SCOPE', /de uma cidade que você não atende/],
  ])(
    'explains a %i without offering a retry that cannot work',
    async (status, code, text) => {
      renderDrawer(() => apiErrorResponse(status, code))

      expect(await screen.findByText(text)).toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Tentar de novo' })
      ).not.toBeInTheDocument()
    }
  )

  it('moves the focus to the explanation when a retry finds the case gone', async () => {
    let status = 500
    renderDrawer(() => apiErrorResponse(status, 'COMPLAINT_NOT_FOUND'))
    const retry = await screen.findByRole('button', { name: 'Tentar de novo' })
    status = 404

    await userEvent.click(retry)

    const explanation = await screen.findByText(
      /Não encontramos esta reclamação/
    )
    await waitFor(() => expect(explanation.parentElement).toHaveFocus())
  })

  it('recovers from a failure, with the focus on the case that came', async () => {
    let fails = true
    renderDrawer(() =>
      fails ? apiErrorResponse(500) : jsonResponse(buildComplaintDetail())
    )
    const retry = await screen.findByRole('button', { name: 'Tentar de novo' })
    fails = false

    await userEvent.click(retry)

    const words = await screen.findByText('“meu filho precisa de pediatra”')
    await waitFor(() => expect(document.activeElement).toContainElement(words))
    expect(document.activeElement).not.toBe(document.body)
  })
})
