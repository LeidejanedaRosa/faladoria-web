import { normalizeForSearch } from '@shared/utils/normalizeForSearch'
import { useQuery } from '@tanstack/react-query'

import { type AccountGroup, GROUP_ROLES } from '../data/accountGroups'
import { type AssignedCity, fetchUsers, type User } from '../services/usersApi'

export const USERS_QUERY_KEY = ['users'] as const

const usersQuery = {
  queryKey: USERS_QUERY_KEY,
  queryFn: ({ signal }: { signal: AbortSignal }) => fetchUsers(signal),
}

export const useUsers = () => useQuery(usersQuery)

/** One account, read from the team list: the API has no route for a single account. Opened from
 * the list, the page shows the cached account at once while the list refreshes, so the form
 * starts from what another admin may have just changed. `null`: not found. */
export const useUser = (userId: string) =>
  useQuery({
    ...usersQuery,
    select: (users: User[]) => users.find(user => user.id === userId) ?? null,
  })

const countActive = (users: User[], group: AccountGroup) =>
  users.filter(
    user => user.status === 'active' && GROUP_ROLES[group].includes(user.role)
  ).length

/** Active accounts per folder, from the same cached list the pages use: no extra request. */
export const useActiveAccountCounts = () =>
  useQuery({
    ...usersQuery,
    select: (users: User[]): Record<AccountGroup, number> => ({
      team: countActive(users, 'team'),
      managers: countActive(users, 'managers'),
    }),
  })

export interface TeamMember {
  id: string
  name: string
  /** Closed by the admin. Other states (first access, expired temporary password) can still take cases. */
  isDeactivated: boolean
}

/** The admins and assistants, by name: the people a case can be with. A closed account stays, so
 * its cases can still be found and passed on. Only the admin may read the list. */
export const useTeamMembers = (enabled: boolean) =>
  useQuery({
    ...usersQuery,
    enabled,
    select: (users: User[]): TeamMember[] =>
      users
        .filter(user => GROUP_ROLES.team.includes(user.role))
        .map(({ id, name, status }) => ({
          id,
          name,
          isDeactivated: status === 'deactivated',
        }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
  })

const sameCity = (a: AssignedCity, b: AssignedCity) =>
  a.state === b.state &&
  normalizeForSearch(a.city) === normalizeForSearch(b.city)

/**
 * The assistants a case of this city can be passed to, by name: the API accepts only an
 * assistant who serves the city, compared without accents or capitals (`VARGINHA` is Varginha).
 * A closed account can no longer take a case. Only the admin may read the list, and pass cases.
 */
export const useCaseAssignees = (city: AssignedCity, enabled: boolean) =>
  useQuery({
    ...usersQuery,
    enabled,
    select: (users: User[]): TeamMember[] =>
      users
        .filter(
          user =>
            user.role === 'assistant' &&
            user.status !== 'deactivated' &&
            user.assignedCities.some(served => sameCity(served, city))
        )
        .map(({ id, name }) => ({ id, name, isDeactivated: false }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
  })
