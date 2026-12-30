import { ApiError } from '@shared/lib/api'
import { describe, expect, it } from 'vitest'

import { identityErrorMessage, noteErrorMessage } from '../notesErrorMessage'

const apiError = (code: string) =>
  new ApiError({ status: 409, code, message: 'Mensagem da API.' })

describe('notesErrorMessage', () => {
  it('should explain that someone else changed the name sharing meanwhile', () => {
    expect(identityErrorMessage(apiError('IDENTITY_SHARING_CONFLICT'))).toMatch(
      /Outra pessoa mudou isso ao mesmo tempo/
    )
  })

  it("should keep the API's message for any other code", () => {
    expect(identityErrorMessage(apiError('SOMETHING_NEW'))).toBe(
      'Mensagem da API.'
    )
    expect(noteErrorMessage(apiError('COMPLAINT_OUT_OF_SCOPE'))).toBe(
      'Mensagem da API.'
    )
  })

  it('should use the generic text off the API, and nothing without an error', () => {
    expect(noteErrorMessage(new Error('boom'))).toMatch(/Tente de novo/)
    expect(identityErrorMessage(new Error('boom'))).toMatch(/Tente de novo/)
    expect(noteErrorMessage(null)).toBeUndefined()
  })
})
