import { ApiError } from '@shared/lib/api'
import { describe, expect, it } from 'vitest'

import {
  assignmentErrorMessage,
  isInvalidAssignee,
} from '../assignmentErrorMessage'

const apiError = (code: string) =>
  new ApiError({ status: 409, code, message: 'Mensagem da API.' })

describe('assignmentErrorMessage', () => {
  it('should explain a case a colleague took first', () => {
    expect(
      assignmentErrorMessage(apiError('COMPLAINT_ALREADY_ASSIGNED'))
    ).toMatch(/Outra pessoa assumiu este caso antes/)
  })

  it('should tell a person who can no longer take the case from other refusals', () => {
    expect(isInvalidAssignee(apiError('INVALID_ASSIGNEE'))).toBe(true)
    expect(isInvalidAssignee(apiError('COMPLAINT_ALREADY_ASSIGNED'))).toBe(
      false
    )
  })

  it("should keep the API's message for an unknown code, and the generic one off the API", () => {
    expect(assignmentErrorMessage(apiError('SOMETHING_NEW'))).toBe(
      'Mensagem da API.'
    )
    expect(assignmentErrorMessage(new Error('boom'))).toMatch(/Tente de novo/)
    expect(assignmentErrorMessage(null)).toBeUndefined()
  })
})
