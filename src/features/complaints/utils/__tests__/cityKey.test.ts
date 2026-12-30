import { describe, expect, it } from 'vitest'

import { cityKeyOf, cityOfKey, servedCityOf } from '../cityKey'

const SERVED = [
  { city: 'Poços de Caldas', state: 'MG' },
  { city: 'Varginha', state: 'MG' },
  { city: 'Varginha', state: 'SP' },
]

describe('cityKey', () => {
  it('should tell apart two cities of the same name in other states', () => {
    expect(
      cityOfKey(SERVED, cityKeyOf({ city: 'Varginha', state: 'SP' }))
    ).toEqual({ city: 'Varginha', state: 'SP' })
    expect(cityOfKey(SERVED, '')).toBeUndefined()
  })

  describe('servedCityOf', () => {
    it('should find the served city the bot saved in capitals and without accents', () => {
      expect(
        servedCityOf(SERVED, { city: 'POCOS DE CALDAS', state: 'MG' })
      ).toEqual({ city: 'Poços de Caldas', state: 'MG' })
    })

    it('should not take a city of the same name in another state', () => {
      expect(
        servedCityOf(SERVED.slice(0, 2), { city: 'Varginha', state: 'SP' })
      ).toBeUndefined()
    })

    it('should find nothing when the person named no city', () => {
      expect(servedCityOf(SERVED, undefined)).toBeUndefined()
    })
  })
})
