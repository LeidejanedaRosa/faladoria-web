import { ApiError } from '@shared/lib/api'
import { describe, expect, it } from 'vitest'

import { sendErrorMessage } from '../sendErrorMessage'

const apiError = (status: number, code: string, message = 'Erro.') =>
  new ApiError({ status, code, message })

describe('sendErrorMessage', () => {
  it('says the text did not go, then what the API did about the invitation', () => {
    expect(
      sendErrorMessage(
        apiError(
          409,
          'CITIZEN_WINDOW_CLOSED',
          'Enviamos um convite para a pessoa retomar a conversa.'
        )
      )
    ).toBe(
      'Sua mensagem não foi enviada. Enviamos um convite para a pessoa retomar a conversa.'
    )
  })

  it('invites another try when WhatsApp did not deliver', () => {
    expect(sendErrorMessage(apiError(502, 'MESSAGE_DELIVERY_FAILED'))).toMatch(
      /Nada foi enviado: tente de novo/
    )
  })

  it('points to the administration when sending is not set up', () => {
    expect(sendErrorMessage(apiError(503, 'MESSAGING_UNAVAILABLE'))).toMatch(
      /Avise a administração/
    )
  })

  it('falls back to a plain retry for anything else', () => {
    const fallback = 'Não foi possível enviar a mensagem agora. Tente de novo.'
    expect(sendErrorMessage(apiError(500, 'INTERNAL_ERROR'))).toBe(fallback)
    expect(sendErrorMessage(new Error('boom'))).toBe(fallback)
  })
})
