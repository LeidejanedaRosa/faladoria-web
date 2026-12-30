import { buildComplaintDetail } from '@/test/fixtures/complaints'

import { describe, expect, it } from 'vitest'

import { caseCityOf } from '../caseCity'

describe('caseCityOf', () => {
  it('should take the city moderation set over the one the person named', () => {
    expect(
      caseCityOf(
        buildComplaintDetail({
          informedLocation: { city: 'Alfenas', state: 'MG' },
        })
      )
    ).toEqual({ city: 'Varginha', state: 'MG' })
  })

  it('should use the city the person named while the case is unpublished', () => {
    expect(
      caseCityOf(
        buildComplaintDetail({
          curatedData: undefined,
          informedLocation: { city: 'Alfenas', state: 'MG' },
        })
      )
    ).toEqual({ city: 'Alfenas', state: 'MG' })
  })

  it('should have no city when the person named none and nobody classified it', () => {
    expect(
      caseCityOf(
        buildComplaintDetail({
          curatedData: undefined,
          informedLocation: undefined,
        })
      )
    ).toBeUndefined()
  })
})
