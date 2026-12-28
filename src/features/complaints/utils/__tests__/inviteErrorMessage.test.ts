import { ApiError } from '@shared/lib/api'
import { describe, expect, it } from 'vitest'

import { inviteErrorMessage } from '../inviteErrorMessage'

const apiError = (status: number, code: string) =>
  new ApiError({ status, code, message: 'Erro.' })

describe('inviteErrorMessage', () => {
  it.each([
    [409, 'INVITE_NOT_NEEDED', /escreva a mensagem, sem precisar de convite/],
    [409, 'ALREADY_INVITED', /Nada foi enviado agora/],
    [502, 'MESSAGE_DELIVERY_FAILED', /Nada foi enviado: tente de novo/],
    [503, 'MESSAGING_UNAVAILABLE', /Avise a administração/],
    [503, 'INVITE_UNAVAILABLE', /Avise a administração/],
  ])('explains a %i %s', (status, code, text) => {
    expect(inviteErrorMessage(apiError(status, code))).toMatch(text)
  })

  it('falls back to a plain retry for anything else', () => {
    const fallback = 'Não foi possível enviar o convite agora. Tente de novo.'
    expect(inviteErrorMessage(apiError(500, 'INTERNAL_ERROR'))).toBe(fallback)
    expect(inviteErrorMessage(new Error('boom'))).toBe(fallback)
  })
})
