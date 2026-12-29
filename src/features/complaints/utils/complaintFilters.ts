import type { ComplaintListFilter } from '../services/complaintsApi'

export interface ComplaintFilters {
  state: string
  city: string
  /** '', MINE, UNASSIGNED or a person's id. */
  assignee: string
}

/** The address values of the two fixed choices: a person's id never looks like them. */
export const MINE = 'comigo'
export const UNASSIGNED = 'sem-responsavel'

/** State → its cities, both sorted as a person reads them. */
export type Places = Map<string, string[]>

interface City {
  city: string
  state: string
}

const byName = (a: string, b: string) => a.localeCompare(b, 'pt-BR')

export const placesOf = (cities: readonly City[]): Places => {
  const byState = new Map<string, Set<string>>()
  for (const { state, city } of cities) {
    byState.set(state, (byState.get(state) ?? new Set()).add(city))
  }
  return new Map(
    [...byState.keys()]
      .sort(byName)
      .map(state => [state, [...byState.get(state)!].sort(byName)])
  )
}

/**
 * A value from the address that is not among the options (an old link, a typo) is ignored, so the
 * list never asks for what the screen does not offer. While the options load, a value is kept as
 * it is: the API checks it, and dropping it would flash the unfiltered list.
 */
export const validFilters = (
  { state, city, assignee }: ComplaintFilters,
  places: Places | undefined,
  /** Missing while the people load: the choice is kept until then. */
  assignees: readonly string[] | undefined
): ComplaintFilters => {
  const valid = {
    state,
    city,
    assignee: !assignees || assignees.includes(assignee) ? assignee : '',
  }
  if (!places) return valid
  const cities = places.get(state)
  if (!cities) return { ...valid, state: '', city: '' }
  return { ...valid, city: cities.includes(city) ? city : '' }
}

export const listFilterOf = ({
  state,
  city,
  assignee,
}: ComplaintFilters): ComplaintListFilter => ({
  state: state || undefined,
  city: (state && city) || undefined,
  assignment:
    assignee === MINE
      ? 'mine'
      : assignee === UNASSIGNED
        ? 'unassigned'
        : undefined,
  assignedTo:
    assignee && assignee !== MINE && assignee !== UNASSIGNED
      ? assignee
      : undefined,
})

/** The place counts once, whether a whole state or one city in it. */
export const activeFilterCount = ({ state, assignee }: ComplaintFilters) =>
  [state, assignee].filter(Boolean).length
