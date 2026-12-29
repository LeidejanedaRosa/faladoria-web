import { ApiError } from '@shared/lib/api'
import { describe, expect, it } from 'vitest'

import { attachmentErrorMessage, isSafeLink } from '../attachmentLink'

const apiError = (status: number, code: string) =>
  new ApiError({ status, code, message: 'Erro.' })

describe('isSafeLink', () => {
  it('accepts an https link, the only kind the storage signs', () => {
    expect(isSafeLink('https://files.example.com/a.jpg?sig=1')).toBe(true)
  })

  it('refuses a link that would run code or skip the encryption', () => {
    expect(isSafeLink('javascript:alert(1)')).toBe(false)
    expect(isSafeLink('data:text/html,<script>alert(1)</script>')).toBe(false)
    expect(isSafeLink('http://files.example.com/a.jpg')).toBe(false)
  })

  it('refuses what is not an address at all', () => {
    expect(isSafeLink('')).toBe(false)
    expect(isSafeLink('/relative/a.jpg')).toBe(false)
  })
})

describe('attachmentErrorMessage', () => {
  it('says opening is not available yet while the storage is not set up', () => {
    expect(
      attachmentErrorMessage(apiError(503, 'ATTACHMENTS_UNAVAILABLE'))
    ).toBe('Abrir anexos ainda não está disponível.')
  })

  it('says the file was not found', () => {
    expect(attachmentErrorMessage(apiError(404, 'ATTACHMENT_NOT_FOUND'))).toBe(
      'Este anexo não foi encontrado.'
    )
  })

  it('falls back to a plain retry for anything else', () => {
    const fallback = 'Não foi possível abrir o anexo agora. Tente de novo.'
    expect(attachmentErrorMessage(apiError(403, 'FORBIDDEN'))).toBe(fallback)
    expect(attachmentErrorMessage(new Error('offline'))).toBe(fallback)
  })
})
