import {
  ALFENAS,
  buildServiceArea,
  VARGINHA,
} from '@/test/fixtures/serviceAreas'
import { buildUser } from '@/test/fixtures/users'
import { calledPaths, jsonResponse, routeApi, stubApi } from '@/test/mockFetch'
import { createQueryWrapper } from '@/test/queryClient'

import type { ReactNode } from 'react'

import { act, renderHook, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  type FilterViewer,
  useComplaintFilters,
  useComplaintListFilter,
} from '../useComplaintFilters'

const CAMPINAS = buildServiceArea({
  id: 'sa_campinas',
  city: 'Campinas',
  state: 'SP',
})
const ADMIN: FilterViewer = {
  id: 'usr_carla',
  role: 'admin',
  assignedCities: [],
}
const ASSISTANT: FilterViewer = {
  id: 'usr_ana',
  role: 'assistant',
  assignedCities: [
    { city: 'Varginha', state: 'MG' },
    { city: 'Alfenas', state: 'MG' },
  ],
}
const MANAGER: FilterViewer = { ...ASSISTANT, id: 'usr_bruno', role: 'manager' }

const TEAM = [
  buildUser({ id: 'usr_carla', name: 'Carla Dias', role: 'admin' }),
  buildUser({ id: 'usr_rita', name: 'Rita Moraes', status: 'deactivated' }),
  buildUser({ id: 'usr_ana', name: 'Ana Souza' }),
  buildUser({ id: 'usr_bruno', name: 'Bruno Lima', role: 'manager' }),
]

let search = ''
const Address = () => {
  search = useLocation().search
  return null
}

const wrapperAt = (at: string) => {
  const Queries = createQueryWrapper()
  return ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[at]}>
      <Queries>
        {children}
        <Address />
      </Queries>
    </MemoryRouter>
  )
}

const setup = (viewer: FilterViewer, at = '/dashboard?situacao=em-analise') => {
  const fetchMock = stubApi()
  routeApi(fetchMock, {
    '/api/service-areas': () =>
      jsonResponse({ serviceAreas: [VARGINHA, ALFENAS, CAMPINAS] }),
    '/api/users': () => jsonResponse(TEAM),
  })
  const hook = renderHook(() => useComplaintFilters(viewer), {
    wrapper: wrapperAt(at),
  })
  return { fetchMock, ...hook }
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('useComplaintFilters', () => {
  describe('the choices of each role', () => {
    it('gives the admin the served cities and the team, without herself, closed accounts kept', async () => {
      const { result } = setup(ADMIN)

      await waitFor(() => expect(result.current.options.people).toBeDefined())
      await waitFor(() => expect(result.current.options.places).toBeDefined())
      expect([...result.current.options.places!]).toEqual([
        ['MG', ['Alfenas', 'Varginha']],
        ['SP', ['Campinas']],
      ])
      expect(result.current.options.people).toEqual([
        { id: 'usr_ana', name: 'Ana Souza', isDeactivated: false },
        { id: 'usr_rita', name: 'Rita Moraes', isDeactivated: true },
      ])
      expect(result.current.options.hasAssignee).toBe(true)
    })

    it('gives the assistant her own cities and asks nothing she may not read', async () => {
      const { result, fetchMock } = setup(ASSISTANT)

      expect([...result.current.options.places!]).toEqual([
        ['MG', ['Alfenas', 'Varginha']],
      ])
      expect(result.current.options.people).toEqual([])
      expect(result.current.options.hasAssignee).toBe(true)
      await new Promise(resolve => setTimeout(resolve, 50))
      expect(calledPaths(fetchMock)).toEqual([])
    })

    it('gives the manager no "Responsável", and ignores one in the address', () => {
      const { result } = setup(MANAGER, '/dashboard?responsavel=comigo')

      expect(result.current.options.hasAssignee).toBe(false)
      expect(result.current.filters.assignee).toBe('')
    })
  })

  describe('the address', () => {
    it('reads the filters next to the open folder', () => {
      const { result } = setup(
        ASSISTANT,
        '/dashboard?situacao=em-analise&estado=MG&cidade=Varginha&responsavel=comigo'
      )

      expect(result.current.filters).toEqual({
        state: 'MG',
        city: 'Varginha',
        assignee: 'comigo',
      })
    })

    it('ignores what the screen does not offer: an unknown state, a city out of it, a stranger', async () => {
      const { result } = setup(
        ADMIN,
        '/dashboard?estado=SP&cidade=Varginha&responsavel=usr_gone'
      )

      await waitFor(() => expect(result.current.options.people).toBeDefined())
      await waitFor(() => expect(result.current.options.places).toBeDefined())
      expect(result.current.filters).toEqual({
        state: 'SP',
        city: '',
        assignee: '',
      })
    })

    it('keeps an address person while the team loads, so the list is not asked twice', () => {
      const { result } = setup(ADMIN, '/dashboard?responsavel=usr_ana')

      expect(result.current.options.people).toBeUndefined()
      expect(result.current.filters.assignee).toBe('usr_ana')
    })

    it('starts another state with all of its cities, and keeps the open folder', () => {
      const { result } = setup(
        ASSISTANT,
        '/dashboard?situacao=em-analise&estado=MG&cidade=Varginha'
      )

      act(() => result.current.setState(''))

      expect(search).toBe('?situacao=em-analise')
    })

    it('writes the state with the city: a city alone means nothing to the API', () => {
      const { result } = setup(ASSISTANT)

      act(() => result.current.setCity('MG', 'Alfenas'))

      expect(new URLSearchParams(search).get('estado')).toBe('MG')
      expect(new URLSearchParams(search).get('cidade')).toBe('Alfenas')
    })

    it('clears every filter, and only the filters', () => {
      const { result } = setup(
        ASSISTANT,
        '/dashboard?situacao=em-analise&estado=MG&cidade=Varginha&responsavel=comigo'
      )

      act(() => result.current.clear())

      expect(search).toBe('?situacao=em-analise')
    })
  })

  describe('when the choices fail to load', () => {
    it('drops the values it cannot confirm, so the fields agree with the list', async () => {
      const fetchMock = stubApi()
      routeApi(fetchMock, {
        '/api/service-areas': () => jsonResponse({ message: 'x' }, 500),
        '/api/users': () => jsonResponse({ message: 'x' }, 500),
      })
      const { result } = renderHook(() => useComplaintFilters(ADMIN), {
        wrapper: wrapperAt('/dashboard?estado=MG&responsavel=usr_ana'),
      })
      expect(result.current.filters).toEqual({
        state: 'MG',
        city: '',
        assignee: 'usr_ana',
      })

      await waitFor(() =>
        expect(result.current.filters).toEqual({
          state: '',
          city: '',
          assignee: '',
        })
      )
      expect(search).toBe('?estado=MG&responsavel=usr_ana')
    })

    it('keeps the fixed choices, which need no list', async () => {
      const fetchMock = stubApi()
      routeApi(fetchMock, {
        '/api/service-areas': () => jsonResponse({ message: 'x' }, 500),
        '/api/users': () => jsonResponse({ message: 'x' }, 500),
      })
      const { result } = renderHook(() => useComplaintFilters(ADMIN), {
        wrapper: wrapperAt('/dashboard?responsavel=comigo'),
      })

      await waitFor(() => expect(result.current.options.people).toEqual([]))
      expect(result.current.filters.assignee).toBe('comigo')
    })
  })
})

describe('useComplaintListFilter', () => {
  it('gives the counts the same filter as the list, person included', () => {
    stubApi()

    const { result } = renderHook(() => useComplaintListFilter(ASSISTANT), {
      wrapper: wrapperAt(
        '/dashboard?estado=MG&cidade=Varginha&responsavel=comigo'
      ),
    })

    expect(result.current).toEqual({
      state: 'MG',
      city: 'Varginha',
      assignment: 'mine',
      assignedTo: undefined,
    })
  })
})
