import { fakeUsersApi } from '@/test/fakeUsersApi'
import { ANA, BRUNO, buildUser, CARLA, DORA } from '@/test/fixtures/users'
import { stubApi } from '@/test/mockFetch'
import { createQueryWrapper, createTestQueryClient } from '@/test/queryClient'

import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  useActiveAccountCounts,
  useCaseAssignees,
  USERS_QUERY_KEY,
  useTeamMembers,
  useUser,
} from '../useUsers'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('useUser', () => {
  it('finds the account in the team list', async () => {
    fakeUsersApi(stubApi(), { users: [ANA, CARLA] })

    const { result } = renderHook(() => useUser('usr_carla'), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() => expect(result.current.data).toEqual(CARLA))
  })

  it('answers null, not an error, for an account not in the list', async () => {
    fakeUsersApi(stubApi(), { users: [ANA] })

    const { result } = renderHook(() => useUser('usr_nobody'), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBeNull()
  })

  // Opened from the list: no loading screen, and the refresh brings what changed meanwhile.
  it('shows the cached account at once, then the refreshed one', async () => {
    fakeUsersApi(stubApi(), {
      users: [{ ...ANA, name: 'Ana Lima' }, CARLA],
    })
    const client = createTestQueryClient()
    client.setQueryData(USERS_QUERY_KEY, [ANA, CARLA])

    const { result } = renderHook(() => useUser('usr_ana'), {
      wrapper: createQueryWrapper(client),
    })

    expect(result.current.data).toEqual(ANA)
    await waitFor(() => expect(result.current.data?.name).toBe('Ana Lima'))
  })
})

describe('useActiveAccountCounts', () => {
  it('counts only the active accounts of each folder', async () => {
    const RITA = buildUser({ id: 'usr_rita', status: 'deactivated' })
    const LUIS = buildUser({ id: 'usr_luis', role: 'manager' })
    fakeUsersApi(stubApi(), { users: [ANA, CARLA, RITA, BRUNO, DORA, LUIS] })

    const { result } = renderHook(() => useActiveAccountCounts(), {
      wrapper: createQueryWrapper(),
    })

    // Team: Ana and Carla (Rita is deactivated). Managers: only Luis (Bruno and Dora have
    // not signed in yet, so they are not active either).
    await waitFor(() =>
      expect(result.current.data).toEqual({ team: 2, managers: 1 })
    )
  })

  it('counts zero in a folder with nobody active', async () => {
    fakeUsersApi(stubApi(), { users: [CARLA] })

    const { result } = renderHook(() => useActiveAccountCounts(), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() =>
      expect(result.current.data).toEqual({ team: 1, managers: 0 })
    )
  })
})

describe('useTeamMembers', () => {
  it('lists the admins and assistants by name, closed accounts kept and marked', async () => {
    const RITA = buildUser({
      id: 'usr_rita',
      name: 'Rita Moraes',
      status: 'deactivated',
    })
    const LUIS = buildUser({ id: 'usr_luis', name: 'Luís', role: 'manager' })
    fakeUsersApi(stubApi(), { users: [RITA, CARLA, LUIS, ANA] })

    const { result } = renderHook(() => useTeamMembers(true), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() =>
      expect(result.current.data).toEqual([
        { id: ANA.id, name: ANA.name, isDeactivated: false },
        { id: CARLA.id, name: CARLA.name, isDeactivated: false },
        { id: 'usr_rita', name: 'Rita Moraes', isDeactivated: true },
      ])
    )
  })

  it('marks as closed only a deactivated account, not one still on its first access', async () => {
    const NEW = buildUser({
      id: 'usr_new',
      name: 'Nina Reis',
      status: 'pendingFirstAccess',
    })
    const EXPIRED = buildUser({
      id: 'usr_old',
      name: 'Otávio Luz',
      status: 'temporaryCredentialExpired',
    })
    fakeUsersApi(stubApi(), { users: [NEW, EXPIRED] })

    const { result } = renderHook(() => useTeamMembers(true), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() =>
      expect(result.current.data?.map(member => member.isDeactivated)).toEqual([
        false,
        false,
      ])
    )
  })

  it('asks nothing when the caller may not read the accounts', async () => {
    const fetchMock = stubApi()

    renderHook(() => useTeamMembers(false), { wrapper: createQueryWrapper() })

    await new Promise(resolve => setTimeout(resolve, 50))
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('useCaseAssignees', () => {
  const VARGINHA = { city: 'VARGINHA', state: 'MG' }

  it('lists only active assistants who serve the case city, by name and whatever the spelling', async () => {
    const LUANA = buildUser({ id: 'usr_luana', name: 'Luana Prado' })
    const RITA = buildUser({
      id: 'usr_rita',
      name: 'Rita Moraes',
      status: 'deactivated',
    })
    const JOAO = buildUser({
      id: 'usr_joao',
      name: 'João Lima',
      assignedCities: [{ city: 'Alfenas', state: 'MG' }],
    })
    const OTHER_STATE = buildUser({
      id: 'usr_sp',
      name: 'Sara Pinto',
      assignedCities: [{ city: 'Varginha', state: 'SP' }],
    })
    const NEW = buildUser({
      id: 'usr_new',
      name: 'Nina Reis',
      status: 'pendingFirstAccess',
    })
    fakeUsersApi(stubApi(), {
      users: [LUANA, RITA, JOAO, OTHER_STATE, NEW, ANA, CARLA, BRUNO],
    })

    const { result } = renderHook(() => useCaseAssignees(VARGINHA, true), {
      wrapper: createQueryWrapper(),
    })

    // No admin (the API takes only assistants), no manager, no closed account, no other city.
    await waitFor(() =>
      expect(result.current.data?.map(person => person.name)).toEqual([
        'Ana Souza',
        'Luana Prado',
        'Nina Reis',
      ])
    )
  })

  it('asks for nothing when the viewer may not read the accounts', () => {
    const fetchMock = stubApi()

    renderHook(() => useCaseAssignees(VARGINHA, false), {
      wrapper: createQueryWrapper(),
    })

    expect(fetchMock).not.toHaveBeenCalled()
  })
})
