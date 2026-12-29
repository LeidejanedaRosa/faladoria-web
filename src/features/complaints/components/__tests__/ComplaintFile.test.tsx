import { buildComplaint } from '@/test/fixtures/complaints'
import {
  apiErrorResponse,
  jsonResponse,
  requestedUrl,
  stubApi,
} from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, type Mock, vi } from 'vitest'

import type { ComplaintStatus } from '../../services/complaintsApi'
import { ComplaintFile } from '../ComplaintFile'

const COUNTS = {
  open: 2,
  inReview: 3,
  inProgress: 5,
  resolved: 12,
  unresolved: 1,
  rejected: 1,
  outOfServiceArea: 0,
}

const Address = () => (
  <output data-testid='search'>{useLocation().search}</output>
)

// One city and the assistant's role: no place to choose and no extra request (the admin reads the
// served cities and the team). Only "Responsável" stands before the folders.
const renderFile = ({
  role = 'assistant',
  at = '/dashboard',
  withCounts = true,
}: {
  role?: 'admin' | 'assistant' | 'manager'
  at?: string
  withCounts?: boolean
} = {}) =>
  render(
    <MemoryRouter initialEntries={[at]}>
      <ComplaintFile
        viewer={{
          id: 'usr_ana',
          role,
          assignedCities: [{ city: 'Varginha', state: 'MG' }],
        }}
        countsByStatus={withCounts ? COUNTS : undefined}
      />
      <Address />
    </MemoryRouter>,
    { wrapper: createQueryWrapper() }
  )

/** Answers every list request with one case named after the statuses asked for. */
const answerByStatus = (fetchMock: Mock<typeof fetch>) =>
  fetchMock.mockImplementation(async input => {
    const statuses = new URL(String(input)).searchParams.getAll('status')
    return jsonResponse({
      complaints: [
        buildComplaint({
          id: statuses.join('+'),
          status: statuses[0] as ComplaintStatus,
          curatedData: {
            title: `Caso ${statuses.join('+')}`,
            city: 'Varginha',
            state: 'MG',
          },
        }),
      ],
    })
  })

/** The tabs, in order, by accessible name: what a screen reader announces for each. */
const expectTabs = (names: string[]) => {
  const tabs = screen.getAllByRole('tab')
  expect(tabs).toHaveLength(names.length)
  names.forEach((name, index) => expect(tabs[index]).toHaveAccessibleName(name))
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('ComplaintFile', () => {
  describe('tabs', () => {
    it('gives each folder its total, adding up the statuses it holds', () => {
      answerByStatus(stubApi())
      renderFile()

      expectTabs([
        'Em aberto 2 casos',
        'Em análise 3 casos',
        'Em andamento 5 casos',
        'Concluídas 13 casos',
        'Encerradas 1 caso',
      ])
    })

    it('shows the folder names alone while the totals load', () => {
      answerByStatus(stubApi())
      renderFile({ withCounts: false })

      expect(screen.getByRole('tab', { name: 'Em aberto' })).toBeInTheDocument()
    })

    it('gives the manager only the published folders', () => {
      answerByStatus(stubApi())
      renderFile({ role: 'manager' })

      expectTabs([
        'Em análise 3 casos',
        'Em andamento 5 casos',
        'Concluídas 13 casos',
      ])
    })

    it('lists the open folder and ties it to its tab', async () => {
      answerByStatus(stubApi())
      renderFile({ at: '/dashboard?situacao=concluidas' })

      const tab = screen.getByRole('tab', { selected: true })
      expect(tab).toHaveTextContent('Concluídas')
      expect(screen.getByRole('tabpanel')).toHaveAccessibleName(
        'Concluídas 13 casos'
      )
      expect(
        await screen.findByText('Caso resolved+unresolved')
      ).toBeInTheDocument()
    })

    it('opens a folder on click and writes it to the address', async () => {
      answerByStatus(stubApi())
      renderFile()

      await userEvent.click(screen.getByRole('tab', { name: /Em andamento/ }))

      expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(
        'Em andamento'
      )
      expect(screen.getByTestId('search')).toHaveTextContent(
        '?situacao=em-andamento'
      )
      expect(await screen.findByText('Caso inProgress')).toBeInTheDocument()
    })

    it('keeps one tab in the Tab order and moves with the arrows, Home and End', async () => {
      answerByStatus(stubApi())
      renderFile()
      const user = userEvent.setup()
      const selected = () => screen.getByRole('tab', { selected: true })

      // From the last filter: jsdom has no CSS, so the phone's "Filtrar" button stays tabbable.
      screen.getByRole('combobox', { name: 'Responsável' }).focus()
      await user.tab()
      expect(selected()).toHaveFocus()
      expect(
        screen.getAllByRole('tab').filter(tab => tab.tabIndex === 0)
      ).toHaveLength(1)

      await user.keyboard('{ArrowRight}')
      expect(selected()).toHaveTextContent('Em análise')
      expect(selected()).toHaveFocus()

      await user.keyboard('{End}')
      expect(selected()).toHaveTextContent('Encerradas')

      await user.keyboard('{ArrowRight}')
      expect(selected()).toHaveTextContent('Em aberto')

      await user.keyboard('{ArrowLeft}')
      expect(selected()).toHaveTextContent('Encerradas')

      await user.keyboard('{Home}')
      expect(selected()).toHaveTextContent('Em aberto')
    })
  })

  it('lets Tab reach an empty folder, right after its tab', async () => {
    stubApi().mockResolvedValue(jsonResponse({ complaints: [] }))
    renderFile()
    await screen.findByText('Nenhuma reclamação nesta pasta.')
    const user = userEvent.setup()
    screen.getByRole('combobox', { name: 'Responsável' }).focus()

    await user.tab()
    await user.tab()

    expect(screen.getByRole('tabpanel')).toHaveFocus()
  })

  describe('list', () => {
    it('names each case status only in a folder that holds more than one', async () => {
      answerByStatus(stubApi())
      const { unmount } = renderFile({ at: '/dashboard?situacao=concluidas' })
      const panel = () => within(screen.getByRole('tabpanel'))

      await screen.findByText('Caso resolved+unresolved')
      expect(panel().getByText('Resolvida')).toBeInTheDocument()
      unmount()

      renderFile({ at: '/dashboard?situacao=em-analise' })
      await screen.findByText('Caso inReview')
      expect(panel().queryByText('Em análise')).not.toBeInTheDocument()
    })

    it('says when a folder is empty', async () => {
      stubApi().mockResolvedValue(jsonResponse({ complaints: [] }))
      renderFile()

      expect(
        await screen.findByText('Nenhuma reclamação nesta pasta.')
      ).toBeInTheDocument()
    })

    it('announces the loading state', () => {
      stubApi().mockReturnValue(new Promise(() => {}))
      renderFile()

      expect(
        within(screen.getByRole('tabpanel')).getByRole('status')
      ).toHaveTextContent('Carregando as reclamações')
    })

    it('offers a retry when the list fails, and lists the cases after it', async () => {
      const fetchMock = stubApi()
      fetchMock.mockResolvedValueOnce(apiErrorResponse(503))
      renderFile()

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não foi possível carregar as reclamações agora.'
      )
      answerByStatus(fetchMock)
      await userEvent.click(
        screen.getByRole('button', { name: 'Tentar de novo' })
      )

      expect(await screen.findByText('Caso open')).toBeInTheDocument()
    })

    it('keeps the loaded cases and the focus when the next page fails, and recovers on the same button', async () => {
      const named = (id: string, title: string) =>
        buildComplaint({
          id,
          curatedData: { title, city: 'Varginha', state: 'MG' },
        })
      stubApi()
        .mockResolvedValueOnce(
          jsonResponse({
            complaints: [named('a', 'Recente')],
            nextCursor: 'c2',
          })
        )
        .mockResolvedValueOnce(apiErrorResponse(503))
        .mockResolvedValueOnce(
          jsonResponse({ complaints: [named('b', 'Antiga')] })
        )
      renderFile()
      const loadMore = () =>
        screen.getByRole('button', { name: 'Carregar mais' })
      await screen.findByText('Recente')

      await userEvent.click(loadMore())

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não foi possível carregar mais reclamações. Tente de novo.'
      )
      expect(screen.getByText('Recente')).toBeInTheDocument()
      expect(loadMore()).toHaveFocus()

      await userEvent.click(loadMore())

      expect(await screen.findByText('Antiga')).toBeInTheDocument()
      expect(screen.getByText('Recente')).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('loads the older cases on request, and hides the button on the last page', async () => {
      const fetchMock = stubApi()
      fetchMock
        .mockResolvedValueOnce(
          jsonResponse({
            complaints: [
              buildComplaint({
                id: 'a',
                curatedData: {
                  title: 'Recente',
                  city: 'Varginha',
                  state: 'MG',
                },
              }),
            ],
            nextCursor: 'c2',
          })
        )
        .mockResolvedValueOnce(
          jsonResponse({
            complaints: [
              buildComplaint({
                id: 'b',
                curatedData: { title: 'Antiga', city: 'Varginha', state: 'MG' },
              }),
            ],
          })
        )
      renderFile()

      await userEvent.click(
        await screen.findByRole('button', { name: 'Carregar mais' })
      )

      expect(await screen.findByText('Antiga')).toBeInTheDocument()
      expect(screen.getByText('Recente')).toBeInTheDocument()
      expect(requestedUrl(fetchMock, 1)).toContain('cursor=c2')
      await waitFor(() =>
        expect(
          screen.queryByRole('button', { name: 'Carregar mais' })
        ).not.toBeInTheDocument()
      )
      // The button left with the last page: focus must not fall back to the top of the page.
      expect(screen.getByText('Antiga').closest('li')).toHaveFocus()
    })
  })

  describe('filters', () => {
    it('asks the list for the filters in the address', async () => {
      const fetchMock = stubApi()
      fetchMock.mockResolvedValue(jsonResponse({ complaints: [] }))
      renderFile({
        at: '/dashboard?situacao=em-analise&responsavel=sem-responsavel',
      })

      await screen.findByText(
        'Nenhuma reclamação nesta pasta com esses filtros.'
      )
      const asked = new URL(requestedUrl(fetchMock)).searchParams
      expect(asked.get('assignment')).toBe('unassigned')
      expect(asked.getAll('status')).toEqual(['inReview'])
    })

    it('asks again, without the filter, once it is cleared', async () => {
      const fetchMock = stubApi()
      // A new Response each time: a body can be read only once.
      fetchMock.mockImplementation(async () => jsonResponse({ complaints: [] }))
      renderFile({ at: '/dashboard?responsavel=comigo' })
      await screen.findByText(
        'Nenhuma reclamação nesta pasta com esses filtros.'
      )

      await userEvent.click(
        screen.getByRole('button', { name: 'Limpar filtros' })
      )

      expect(
        await screen.findByText('Nenhuma reclamação nesta pasta.')
      ).toBeInTheDocument()
      expect(
        new URL(requestedUrl(fetchMock, 1)).searchParams.has('assignment')
      ).toBe(false)
    })

    it('keeps the folder numbers with a person chosen: the counts follow the same filter', () => {
      answerByStatus(stubApi())
      renderFile({ at: '/dashboard?responsavel=comigo' })

      expectTabs([
        'Em aberto 2 casos',
        'Em análise 3 casos',
        'Em andamento 5 casos',
        'Concluídas 13 casos',
        'Encerradas 1 caso',
      ])
    })
  })
})
