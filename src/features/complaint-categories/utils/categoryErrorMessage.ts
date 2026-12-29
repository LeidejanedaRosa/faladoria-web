import { isApiError } from '@shared/lib/api'

import { CATEGORIES_CONTENT } from '../data/categoriesContent'

const { errors } = CATEGORIES_CONTENT

const KNOWN_CODES = [
  'COMPLAINT_CATEGORY_ALREADY_EXISTS',
  'COMPLAINT_CATEGORY_NOT_FOUND',
  'COMPLAINT_CATEGORY_ALREADY_REMOVED',
  'COMPLAINT_CATEGORY_NOT_REMOVED',
  'COMPLAINT_CATEGORY_CONCURRENT_CHANGE',
  'FORBIDDEN',
] as const

type KnownCode = (typeof KNOWN_CODES)[number]

const isKnownCode = (code: string): code is KnownCode =>
  (KNOWN_CODES as readonly string[]).includes(code)

/** Codes after which the list on screen is out of date and is fetched again. */
export const STALE_LIST_CODES: readonly string[] = [
  'COMPLAINT_CATEGORY_NOT_FOUND',
  'COMPLAINT_CATEGORY_ALREADY_REMOVED',
  'COMPLAINT_CATEGORY_NOT_REMOVED',
  'COMPLAINT_CATEGORY_CONCURRENT_CHANGE',
]

export const isDuplicateName = (error: unknown) =>
  isApiError(error) && error.code === 'COMPLAINT_CATEGORY_ALREADY_EXISTS'

/** Decides by the API's stable `code`; anything unknown keeps the API's own message. */
export const categoryErrorMessage = (error: unknown): string | undefined => {
  if (!error) return undefined
  if (!isApiError(error)) return errors.generic
  return isKnownCode(error.code) ? errors[error.code] : error.message
}
