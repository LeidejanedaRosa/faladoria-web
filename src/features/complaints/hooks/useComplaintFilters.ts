import { useMemo } from 'react'

import { useServiceAreas } from '@features/service-areas'
import { type TeamMember, useTeamMembers } from '@features/users'
import { useSearchParams } from 'react-router-dom'

import {
  type ComplaintFilters,
  MINE,
  type Places,
  placesOf,
  UNASSIGNED,
  validFilters,
} from '../utils/complaintFilters'

const PARAMS = {
  state: 'estado',
  city: 'cidade',
  assignee: 'responsavel',
} as const

/** Who is filtering: the role picks the choices, the cities come from the session. */
export interface FilterViewer {
  id: string
  role: 'admin' | 'assistant' | 'manager'
  assignedCities: readonly { city: string; state: string }[]
}

export interface FilterOptions {
  /** Missing while the admin's served cities load. */
  places: Places | undefined
  /** Other people the cases can be with: only the admin lists them. Missing while they load. */
  people: readonly TeamMember[] | undefined
  /** The manager has no "Responsável" filter. */
  hasAssignee: boolean
}

const NONE = [] as const

const useFilterOptions = (viewer: FilterViewer): FilterOptions => {
  const isAdmin = viewer.role === 'admin'
  const areas = useServiceAreas('active', isAdmin)
  const members = useTeamMembers(isAdmin)
  // A failed list counts as empty: a value from the address it can't confirm is then dropped, so
  // the fields never show "Todos" over a list still filtered by it. The address keeps the value.
  const cities = isAdmin
    ? (areas.data ?? (areas.isError ? NONE : undefined))
    : viewer.assignedCities
  const places = useMemo(() => cities && placesOf(cities), [cities])
  const people = useMemo(() => {
    if (!isAdmin) return []
    const found = members.data ?? (members.isError ? NONE : undefined)
    return found?.filter(member => member.id !== viewer.id)
  }, [isAdmin, members.data, members.isError, viewer.id])
  return { places, people, hasAssignee: viewer.role !== 'manager' }
}

/**
 * The filters live in the address, next to the open folder, so a reload, Back from a case and a
 * shared link keep them. Each change replaces the entry: Back leaves the list instead of undoing
 * one choice at a time.
 */
export const useComplaintFilters = (viewer: FilterViewer) => {
  const options = useFilterOptions(viewer)
  const [params, setParams] = useSearchParams()
  const { people, hasAssignee } = options
  const assignees = !hasAssignee
    ? []
    : people && [MINE, UNASSIGNED, ...people.map(person => person.id)]
  const filters = validFilters(
    {
      state: params.get(PARAMS.state) ?? '',
      city: params.get(PARAMS.city) ?? '',
      assignee: params.get(PARAMS.assignee) ?? '',
    },
    options.places,
    assignees
  )

  const write = (changes: Partial<ComplaintFilters>) =>
    setParams(
      current => {
        const next = new URLSearchParams(current)
        for (const [field, value] of Object.entries(changes)) {
          const name = PARAMS[field as keyof ComplaintFilters]
          if (value) next.set(name, value)
          else next.delete(name)
        }
        return next
      },
      { replace: true, preventScrollReset: true }
    )

  return {
    filters,
    options,
    // A city belongs to one state: another state starts with all of its cities.
    setState: (state: string) => write({ state, city: '' }),
    setCity: (state: string, city: string) => write({ state, city }),
    setAssignee: (assignee: string) => write({ assignee }),
    clear: () => write({ state: '', city: '', assignee: '' }),
  }
}

/** The chosen place only, for the folder counts: they follow the place, not the person. */
export const useComplaintPlace = (viewer: FilterViewer) => {
  const { state, city } = useComplaintFilters(viewer).filters
  return { state: state || undefined, city: (state && city) || undefined }
}
