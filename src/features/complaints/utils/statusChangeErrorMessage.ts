import { isApiError } from '@shared/lib/api'

import { STATUS_CHANGE_CONTENT } from '../data/statusChangeContent'

const { errors } = STATUS_CHANGE_CONTENT

const KNOWN_CODES = [
  'INVALID_COMPLAINT_TRANSITION',
  'COMPLAINT_CHANGED',
  'COMPLAINT_NOT_ASSIGNED_TO_YOU',
] as const

type KnownCode = (typeof KNOWN_CODES)[number]

const isKnownCode = (code: string): code is KnownCode =>
  (KNOWN_CODES as readonly string[]).includes(code)

/** The public message names the person: the API's own text says where that detail belongs. */
export const identityLeakMessage = (error: unknown) =>
  isApiError(error) && error.code === 'PUBLIC_MESSAGE_REVEALS_IDENTITY'
    ? error.message
    : undefined

/** For the whole form. Decides by the API's stable `code`; anything unknown keeps its message. */
export const statusChangeErrorMessage = (
  error: unknown
): string | undefined => {
  if (!error || identityLeakMessage(error)) return undefined
  if (!isApiError(error)) return errors.generic
  return isKnownCode(error.code) ? errors[error.code] : error.message
}
