import { ApiError } from '@shared/lib/api'
import { describe, expect, it } from 'vitest'

import {
  isDuplicateName,
  placeErrorMessage,
  STALE_LIST_CODES,
} from '../placeErrorMessage'

const apiError = (status: number, code: string, message = 'Erro da API.') =>
  new ApiError({ status, code, message })

describe('placeErrorMessage', () => {
  it('says nothing when nothing failed', () => {
    expect(placeErrorMessage(null)).toBeUndefined()
  })

  it('says a repeated name is repeated in this city, not in the whole list', () => {
    expect(
      placeErrorMessage(apiError(409, 'OCCURRENCE_PLACE_ALREADY_EXISTS'))
    ).toBe('Já existe um local com este nome nesta cidade.')
  })

  it('tells the admin to reactivate a city that stopped being served', () => {
    expect(
      placeErrorMessage(apiError(400, 'OCCURRENCE_PLACE_CITY_NOT_SERVED'))
    ).toMatch(/Reative a cidade/)
  })

  it('keeps the API text for a code it does not know, and a plain retry offline', () => {
    expect(placeErrorMessage(apiError(400, 'NEW_CODE', 'Texto novo.'))).toBe(
      'Texto novo.'
    )
    expect(placeErrorMessage(new Error('offline'))).toBe(
      'Não foi possível concluir agora. Tente de novo em instantes.'
    )
  })
})

describe('isDuplicateName', () => {
  it('is true only for the repeated-name refusal', () => {
    expect(
      isDuplicateName(apiError(409, 'OCCURRENCE_PLACE_ALREADY_EXISTS'))
    ).toBe(true)
    expect(isDuplicateName(apiError(409, 'OCCURRENCE_PLACE_NOT_REMOVED'))).toBe(
      false
    )
  })
})

describe('STALE_LIST_CODES', () => {
  it('lists the answers that mean the screen is out of date, not a bad entry', () => {
    expect(STALE_LIST_CODES).toContain('OCCURRENCE_PLACE_CONCURRENT_CHANGE')
    expect(STALE_LIST_CODES).not.toContain('OCCURRENCE_PLACE_ALREADY_EXISTS')
    expect(STALE_LIST_CODES).not.toContain('OCCURRENCE_PLACE_CITY_NOT_SERVED')
  })
})
