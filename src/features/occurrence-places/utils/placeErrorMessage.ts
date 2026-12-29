import { isApiError } from '@shared/lib/api'

import { PLACES_CONTENT } from '../data/placesContent'

const { errors } = PLACES_CONTENT

const KNOWN_CODES = [
  'OCCURRENCE_PLACE_ALREADY_EXISTS',
  'OCCURRENCE_PLACE_CITY_NOT_SERVED',
  'OCCURRENCE_PLACE_NOT_FOUND',
  'OCCURRENCE_PLACE_ALREADY_REMOVED',
  'OCCURRENCE_PLACE_NOT_REMOVED',
  'OCCURRENCE_PLACE_CONCURRENT_CHANGE',
  'FORBIDDEN',
] as const

type KnownCode = (typeof KNOWN_CODES)[number]

const isKnownCode = (code: string): code is KnownCode =>
  (KNOWN_CODES as readonly string[]).includes(code)

/** Codes after which the list on screen is out of date and is fetched again. */
export const STALE_LIST_CODES: readonly string[] = [
  'OCCURRENCE_PLACE_NOT_FOUND',
  'OCCURRENCE_PLACE_ALREADY_REMOVED',
  'OCCURRENCE_PLACE_NOT_REMOVED',
  'OCCURRENCE_PLACE_CONCURRENT_CHANGE',
]

export const isDuplicateName = (error: unknown) =>
  isApiError(error) && error.code === 'OCCURRENCE_PLACE_ALREADY_EXISTS'

/** Decides by the API's stable `code`; anything unknown keeps the API's own message. */
export const placeErrorMessage = (error: unknown): string | undefined => {
  if (!error) return undefined
  if (!isApiError(error)) return errors.generic
  return isKnownCode(error.code) ? errors[error.code] : error.message
}
