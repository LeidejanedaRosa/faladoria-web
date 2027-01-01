import { ApiError } from '@shared/lib/api'
import { describe, expect, it } from 'vitest'

import {
  fieldOfModerationError,
  moderationErrorMessage,
} from '../moderationErrorMessage'

const apiError = (code: string, message = 'Mensagem da API.') =>
  new ApiError({ status: 400, code, message })

describe('moderationErrorMessage', () => {
  it('should tie a list that changed meanwhile to the field chosen from it', () => {
    expect(fieldOfModerationError(apiError('INVALID_COMPLAINT_CATEGORY'))).toBe(
      'categoryId'
    )
    expect(fieldOfModerationError(apiError('CURATED_CITY_NOT_SERVED'))).toBe(
      'cityKey'
    )
    expect(fieldOfModerationError(apiError('INVALID_OCCURRENCE_PLACE'))).toBe(
      'occurrencePlaceId'
    )
    expect(
      fieldOfModerationError(apiError('INVALID_COMPLAINT_TRANSITION'))
    ).toBeUndefined()
  })

  it('should explain a known code in its own words', () => {
    expect(
      moderationErrorMessage(apiError('INVALID_COMPLAINT_TRANSITION'))
    ).toMatch(/Outra pessoa já tratou este caso/)
  })

  it('should say a correction has nothing to correct on a case never published', () => {
    const error = apiError('COMPLAINT_NOT_PUBLISHED')

    expect(moderationErrorMessage(error)).toMatch(/nunca foi publicado/)
    expect(fieldOfModerationError(error)).toBeUndefined()
  })

  it("should keep the API's message for a code it does not know", () => {
    expect(moderationErrorMessage(apiError('SOMETHING_NEW'))).toBe(
      'Mensagem da API.'
    )
  })

  it('should give the generic text for a failure that is not from the API', () => {
    expect(moderationErrorMessage(new Error('boom'))).toMatch(/Tente de novo/)
    expect(moderationErrorMessage(null)).toBeUndefined()
  })
})
