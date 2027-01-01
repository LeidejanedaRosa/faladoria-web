import { isApiError } from '@shared/lib/api'

import { MODERATION_CONTENT } from '../data/moderationContent'
import type { PublishValues } from '../schemas/moderationSchemas'

const { errors } = MODERATION_CONTENT

/** A choice the API refused because the list changed meanwhile: the field it belongs to. */
const FIELD_OF_CODE: Partial<Record<string, keyof PublishValues>> = {
  INVALID_COMPLAINT_CATEGORY: 'categoryId',
  CURATED_CITY_NOT_SERVED: 'cityKey',
  INVALID_OCCURRENCE_PLACE: 'occurrencePlaceId',
}

const KNOWN_CODES = [
  'INVALID_COMPLAINT_CATEGORY',
  'CURATED_CITY_NOT_SERVED',
  'INVALID_OCCURRENCE_PLACE',
  'INVALID_COMPLAINT_TRANSITION',
  'COMPLAINT_CHANGED',
  'COMPLAINT_NOT_PUBLISHED',
] as const

type KnownCode = (typeof KNOWN_CODES)[number]

const isKnownCode = (code: string): code is KnownCode =>
  (KNOWN_CODES as readonly string[]).includes(code)

export const fieldOfModerationError = (error: unknown) =>
  isApiError(error) ? FIELD_OF_CODE[error.code] : undefined

/** Decides by the API's stable `code`; anything unknown keeps the API's own message. */
export const moderationErrorMessage = (error: unknown): string | undefined => {
  if (!error) return undefined
  if (!isApiError(error)) return errors.generic
  return isKnownCode(error.code) ? errors[error.code] : error.message
}
