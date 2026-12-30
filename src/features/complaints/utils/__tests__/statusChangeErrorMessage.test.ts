import { ApiError } from '@shared/lib/api'
import { describe, expect, it } from 'vitest'

import {
  identityLeakMessage,
  statusChangeErrorMessage,
} from '../statusChangeErrorMessage'

const apiError = (code: string, message = 'Mensagem da API.') =>
  new ApiError({ status: 400, code, message })

const LEAK = apiError(
  'PUBLIC_MESSAGE_REVEALS_IDENTITY',
  'A mensagem para o quadro público não pode conter o nome da pessoa.'
)

describe('statusChangeErrorMessage', () => {
  it("should hand the field the API's own words when the message names the person", () => {
    expect(identityLeakMessage(LEAK)).toBe(
      'A mensagem para o quadro público não pode conter o nome da pessoa.'
    )
    expect(identityLeakMessage(apiError('COMPLAINT_CHANGED'))).toBeUndefined()
  })

  it('should leave a leak to the field, not to the whole form', () => {
    expect(statusChangeErrorMessage(LEAK)).toBeUndefined()
  })

  it('should explain the changes someone else made meanwhile', () => {
    expect(
      statusChangeErrorMessage(apiError('INVALID_COMPLAINT_TRANSITION'))
    ).toMatch(/Outra pessoa já mudou a situação/)
    expect(statusChangeErrorMessage(apiError('COMPLAINT_CHANGED'))).toMatch(
      /Nada foi gravado/
    )
    expect(
      statusChangeErrorMessage(apiError('COMPLAINT_NOT_ASSIGNED_TO_YOU'))
    ).toMatch(/não está mais com você/)
  })

  it("should keep the API's message for an unknown code, and the generic one off the API", () => {
    expect(statusChangeErrorMessage(apiError('SOMETHING_NEW'))).toBe(
      'Mensagem da API.'
    )
    expect(statusChangeErrorMessage(new Error('boom'))).toMatch(/Tente de novo/)
    expect(statusChangeErrorMessage(null)).toBeUndefined()
  })
})
