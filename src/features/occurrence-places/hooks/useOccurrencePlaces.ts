import type { ListStatus } from '@shared/utils/listStatus'
import { useQuery } from '@tanstack/react-query'

import {
  fetchOccurrencePlaces,
  type PlaceCity,
} from '../services/occurrencePlacesApi'

export const PLACES_QUERY_KEY = ['occurrence-places'] as const

export const useOccurrencePlaces = (
  { city, state }: PlaceCity,
  status: ListStatus,
  /** Off until there is a city to ask about (a form where the city is still to be chosen). */
  enabled = true
) =>
  useQuery({
    queryKey: [...PLACES_QUERY_KEY, state, city, status],
    queryFn: ({ signal }) =>
      fetchOccurrencePlaces({ status, city, state }, signal),
    enabled,
  })
