import { apiRequest } from '@shared/lib/api'
import type { ListStatus } from '@shared/utils/listStatus'

export const PLACE_TYPES = [
  'ubs',
  'upa',
  'hospital',
  'polyclinic',
  'caps',
  'pharmacy',
  'laboratory',
  'other',
] as const

export type PlaceType = (typeof PLACE_TYPES)[number]

/** A health unit of a served city, where a complaint happened (docs/API.md, 10). */
export interface OccurrencePlace {
  id: string
  name: string
  type: PlaceType
  neighborhood: string | null
  city: string
  state: string
  addedAt: string
  /** `null` while it is in force. */
  removedAt: string | null
}

export interface PlaceCity {
  city: string
  state: string
}

/** What the admin sets on creating a place and may fix later; the city never changes. */
export interface PlaceDetails {
  name: string
  type: PlaceType
  /** Empty means "not said": the API stores it as `null`. */
  neighborhood: string
}

export const fetchOccurrencePlaces = (
  { status, city, state }: PlaceCity & { status: ListStatus },
  signal?: AbortSignal
) =>
  apiRequest<{ occurrencePlaces: OccurrencePlace[] }>(
    '/api/occurrence-places',
    { query: { status, state, city }, signal }
  ).then(({ occurrencePlaces }) => occurrencePlaces)

export const createOccurrencePlace = (place: PlaceDetails & PlaceCity) =>
  apiRequest<{ occurrencePlaceId: string }>('/api/occurrence-places', {
    method: 'POST',
    body: place,
  })

export const updateOccurrencePlace = ({
  occurrencePlaceId,
  ...details
}: PlaceDetails & { occurrencePlaceId: string }) =>
  apiRequest<{ occurrencePlaceId: string }>('/api/occurrence-places/update', {
    method: 'POST',
    body: { occurrencePlaceId, ...details },
  })

export const removeOccurrencePlace = (occurrencePlaceId: string) =>
  apiRequest<{ occurrencePlaceId: string; removedAt: string }>(
    '/api/occurrence-places/remove',
    { method: 'POST', body: { occurrencePlaceId } }
  )

export const reactivateOccurrencePlace = (occurrencePlaceId: string) =>
  apiRequest<{ occurrencePlaceId: string }>(
    '/api/occurrence-places/reactivate',
    { method: 'POST', body: { occurrencePlaceId } }
  )
