import { ApiError } from '@shared/lib/api'
import { describe, expect, it } from 'vitest'

import {
  categoryErrorMessage,
  isDuplicateName,
  STALE_LIST_CODES,
} from '../categoryErrorMessage'

const apiError = (status: number, code: string, message = 'Erro da API.') =>
  new ApiError({ status, code, message })

describe('categoryErrorMessage', () => {
  it('says nothing when nothing failed', () => {
    expect(categoryErrorMessage(null)).toBeUndefined()
  })

  it('explains a repeated name, counting case and accents as the same', () => {
    expect(
      categoryErrorMessage(apiError(409, 'COMPLAINT_CATEGORY_ALREADY_EXISTS'))
    ).toBe(
      'Já existe uma classificação com este nome (sem contar maiúsculas e acentos).'
    )
  })

  it('says the list was reloaded after someone else changed it', () => {
    expect(
      categoryErrorMessage(
        apiError(409, 'COMPLAINT_CATEGORY_CONCURRENT_CHANGE')
      )
    ).toMatch(/A lista foi recarregada/)
  })

  it('keeps the API text for a code it does not know, and a plain retry offline', () => {
    expect(categoryErrorMessage(apiError(400, 'NEW_CODE', 'Texto novo.'))).toBe(
      'Texto novo.'
    )
    expect(categoryErrorMessage(new Error('offline'))).toBe(
      'Não foi possível concluir agora. Tente de novo em instantes.'
    )
  })
})

describe('isDuplicateName', () => {
  it('is true only for the repeated-name refusal', () => {
    expect(
      isDuplicateName(apiError(409, 'COMPLAINT_CATEGORY_ALREADY_EXISTS'))
    ).toBe(true)
    expect(
      isDuplicateName(apiError(409, 'COMPLAINT_CATEGORY_NOT_REMOVED'))
    ).toBe(false)
  })
})

describe('STALE_LIST_CODES', () => {
  it('lists the answers that mean the screen is out of date, not a bad name', () => {
    expect(STALE_LIST_CODES).toContain('COMPLAINT_CATEGORY_CONCURRENT_CHANGE')
    expect(STALE_LIST_CODES).not.toContain('COMPLAINT_CATEGORY_ALREADY_EXISTS')
  })
})
