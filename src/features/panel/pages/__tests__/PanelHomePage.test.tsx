import { TEAM_COUNTS } from '@/test/fixtures/complaintCounts'
import { buildComplaint } from '@/test/fixtures/complaints'
import { buildSessionUser } from '@/test/fixtures/session'
import {
  apiErrorResponse,
  jsonResponse,
  routeApi,
  stubApi,
} from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import type { SessionUser } from '@features/auth/services/authApi'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PanelHomePage } from '../PanelHomePage'

const renderHome = (user: SessionUser) =>
  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route path='/dashboard' element={<Outlet context={{ user }} />}>
          <Route index element={<PanelHomePage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
    { wrapper: createQueryWrapper() }
  )

/** The two routes the home asks for: the numbers and the open folder's cases. */
const stubHomeApi = () => {
  const fetchMock = stubApi()
  routeApi(fetchMock, {
    '/api/complaints/counts': () => jsonResponse(TEAM_COUNTS),
    '/api/complaints': () => jsonResponse({ complaints: [] }),
  })
  return fetchMock
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('PanelHomePage', () => {
  it('greets by first name and states role and cities', () => {
    stubHomeApi()

    renderHome(
      buildSessionUser({
        role: 'manager',
        assignedCities: [
          { city: 'Varginha', state: 'MG' },
          { city: 'Alfenas', state: 'MG' },
        ],
      })
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'Olá, Ana' })
    ).toBeInTheDocument()
    expect(
      screen.getByText('Gestão de saúde · Varginha/MG, Alfenas/MG')
    ).toBeInTheDocument()
  })

  it('says the administration sees every city', () => {
    stubHomeApi()

    renderHome(buildSessionUser({ role: 'admin', assignedCities: [] }))

    expect(
      screen.getByText('Administração · todas as cidades')
    ).toBeInTheDocument()
  })

  it('explains why someone without a city sees nothing, and does not ask for zeros', () => {
    const fetchMock = stubApi()

    renderHome(buildSessionUser({ role: 'assistant', assignedCities: [] }))

    expect(
      screen.getByText(/Você ainda não tem cidade atribuída/)
    ).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows the team their inbox and the complaints file, with the totals on the tabs', async () => {
    stubHomeApi()

    renderHome(buildSessionUser({ role: 'assistant' }))

    expect(
      await screen.findByRole('heading', { name: 'O que precisa de você' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Reclamações por situação' })
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('tab', { name: 'Em aberto 2 casos' })
    ).toBeInTheDocument()
  })

  it('shows the manager the file without the team inbox, and no placeholder for it', async () => {
    stubHomeApi()

    renderHome(buildSessionUser({ role: 'manager' }))

    expect(screen.queryByText('Carregando os números…')).not.toBeInTheDocument()
    expect(
      await screen.findByRole('tab', { name: 'Em análise 3 casos' })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'O que precisa de você' })
    ).not.toBeInTheDocument()
  })

  it('tells the manager the totals failed, keeps the list working, and recovers on retry', async () => {
    let countsFail = true
    routeApi(stubApi(), {
      '/api/complaints/counts': () =>
        countsFail ? apiErrorResponse(503) : jsonResponse(TEAM_COUNTS),
      '/api/complaints': () =>
        jsonResponse({
          complaints: [
            buildComplaint({
              curatedData: {
                title: 'Falta de pediatra',
                city: 'Varginha',
                state: 'MG',
              },
            }),
          ],
        }),
    })
    renderHome(buildSessionUser({ role: 'manager' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os números agora.'
    )
    expect(await screen.findByText('Falta de pediatra')).toBeInTheDocument()

    countsFail = false
    await userEvent.click(
      screen.getByRole('button', { name: 'Tentar de novo' })
    )

    const tab = await screen.findByRole('tab', { name: 'Em análise 3 casos' })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    // The retry button is gone: focus waits on the block that holds the file.
    expect(document.activeElement).not.toBe(document.body)
    expect(document.activeElement).toContainElement(tab)
  })

  it('shows the team a single notice when the totals fail', async () => {
    routeApi(stubApi(), {
      '/api/complaints/counts': () => apiErrorResponse(503),
      '/api/complaints': () => jsonResponse({ complaints: [] }),
    })

    renderHome(buildSessionUser({ role: 'assistant' }))

    expect(await screen.findAllByRole('alert')).toHaveLength(1)
  })

  it('keeps the page out of search engines', () => {
    stubHomeApi()

    renderHome(buildSessionUser())

    expect(
      document.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content
    ).toBe('noindex, nofollow')
  })
})
