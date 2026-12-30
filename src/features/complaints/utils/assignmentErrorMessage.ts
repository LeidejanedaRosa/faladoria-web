import { isApiError } from '@shared/lib/api'

import { ASSIGNMENT_CONTENT } from '../data/assignmentContent'

const { errors } = ASSIGNMENT_CONTENT

const KNOWN_CODES = ['COMPLAINT_ALREADY_ASSIGNED', 'INVALID_ASSIGNEE'] as const

type KnownCode = (typeof KNOWN_CODES)[number]

const isKnownCode = (code: string): code is KnownCode =>
  (KNOWN_CODES as readonly string[]).includes(code)

export const isInvalidAssignee = (error: unknown) =>
  isApiError(error) && error.code === 'INVALID_ASSIGNEE'

/** Decides by the API's stable `code`; anything unknown keeps the API's own message. */
export const assignmentErrorMessage = (error: unknown): string | undefined => {
  if (!error) return undefined
  if (!isApiError(error)) return errors.generic
  return isKnownCode(error.code) ? errors[error.code] : error.message
}
