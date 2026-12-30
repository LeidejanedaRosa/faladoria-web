import { isApiError } from '@shared/lib/api'

import { IDENTITY_CONTENT, NOTES_CONTENT } from '../data/notesContent'

/** Off the API, the generic text; from it, its own message, which is already in Portuguese. */
const fromApi = (error: unknown, generic: string) => {
  if (!error) return undefined
  return isApiError(error) ? error.message : generic
}

export const noteErrorMessage = (error: unknown) =>
  fromApi(error, NOTES_CONTENT.errors.generic)

/** Decides by the API's stable `code`: someone else changed the name's state meanwhile. */
export const identityErrorMessage = (error: unknown) =>
  isApiError(error) && error.code === 'IDENTITY_SHARING_CONFLICT'
    ? IDENTITY_CONTENT.errors.IDENTITY_SHARING_CONFLICT
    : fromApi(error, IDENTITY_CONTENT.errors.generic)
