import type { OccurrencePlace } from '@features/occurrence-places/services/occurrencePlacesApi'
import type { ServiceArea } from '@features/service-areas'

import { buildPlace } from './fixtures/occurrencePlaces'
import { apiErrorResponse, jsonResponse, type stubApi } from './mockFetch'

interface FakeOptions {
  cities?: ServiceArea[]
  places?: OccurrencePlace[]
  /** Answers every change with this error code instead of applying it. */
  failChangesWith?: { status: number; code: string }
  /** Holds every change until it resolves: what the screen does while a save is pending. */
  holdChanges?: Promise<unknown>
  /** The place lists fail to load until `state.listDown` is set back to false. */
  listDown?: boolean
}

type Body = Record<string, string | null>

const bodyOf = (init?: RequestInit) =>
  (init?.body ? JSON.parse(String(init.body)) : {}) as Body

/**
 * The served cities and the place routes, with state: a removal really moves the place, and the
 * list answers by city and status, so a test follows the whole flow the way the API would.
 */
export const fakeOccurrencePlacesApi = (
  fetchMock: ReturnType<typeof stubApi>,
  {
    cities = [],
    places = [],
    failChangesWith,
    holdChanges,
    listDown = false,
  }: FakeOptions = {}
) => {
  // Copies of each item: an edit must not change the fixtures the next test starts from.
  const state = {
    places: places.map(item => ({ ...item })),
    sent: [] as Body[],
    listDown,
  }
  const find = (id: string | null) => {
    const place = state.places.find(item => item.id === id)
    if (!place) throw new Error(`Unknown place: ${id}`)
    return place
  }

  const changes: Record<string, (body: Body) => void> = {
    '/api/occurrence-places': body =>
      state.places.push(
        buildPlace({
          ...(body as Partial<OccurrencePlace>),
          id: `place_${body.name}`,
          neighborhood: body.neighborhood || null,
        })
      ),
    '/api/occurrence-places/update': ({ occurrencePlaceId, ...details }) =>
      Object.assign(find(occurrencePlaceId), details, {
        neighborhood: details.neighborhood || null,
      }),
    '/api/occurrence-places/remove': ({ occurrencePlaceId }) => {
      find(occurrencePlaceId).removedAt = '2026-12-29T12:00:00.000Z'
    },
    '/api/occurrence-places/reactivate': ({ occurrencePlaceId }) => {
      find(occurrencePlaceId).removedAt = null
    },
  }

  fetchMock.mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    const query = url.searchParams
    if (init?.method === 'POST') {
      await holdChanges
      if (failChangesWith)
        return apiErrorResponse(failChangesWith.status, failChangesWith.code)
      state.sent.push(bodyOf(init))
      changes[url.pathname](bodyOf(init))
      return jsonResponse({ occurrencePlaceId: 'place_1' })
    }
    if (url.pathname === '/api/service-areas') {
      return jsonResponse({ serviceAreas: cities })
    }
    if (url.pathname === '/api/occurrence-places') {
      if (state.listDown) return apiErrorResponse(500)
      const removed = query.get('status') === 'removed'
      return jsonResponse({
        occurrencePlaces: state.places.filter(
          item =>
            item.state === query.get('state') &&
            item.city === query.get('city') &&
            Boolean(item.removedAt) === removed
        ),
      })
    }
    throw new Error(`Unexpected call: ${url.pathname}`)
  })

  return state
}
