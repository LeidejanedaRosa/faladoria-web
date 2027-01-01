import { describe, expect, it } from 'vitest'

import { curationValuesOf, isSameCuration } from '../curationValues'

const CURATED = {
  title: 'Falta de pediatra',
  description: 'A UBS está sem pediatra.',
  city: 'Poços de Caldas',
  state: 'MG',
  categoryId: 'cat_1',
  occurrencePlaceId: 'place_1',
}

describe('curationValuesOf', () => {
  it('should start the form from the published curation, with the city as its select key', () => {
    expect(curationValuesOf(CURATED)).toEqual({
      title: 'Falta de pediatra',
      description: 'A UBS está sem pediatra.',
      cityKey: 'MG/Poços de Caldas',
      categoryId: 'cat_1',
      occurrencePlaceId: 'place_1',
    })
  })

  it('should leave a choice the curation lacks for the person to make', () => {
    const values = curationValuesOf({
      ...CURATED,
      categoryId: undefined,
      occurrencePlaceId: undefined,
    })

    expect(values.categoryId).toBe('')
    expect(values.occurrencePlaceId).toBe('')
  })
})

describe('isSameCuration', () => {
  const values = curationValuesOf(CURATED)

  it('should tell an untouched curation', () => {
    expect(isSameCuration({ ...values }, values)).toBe(true)
  })

  it.each(Object.keys(values) as (keyof typeof values)[])(
    'should tell a change in %s',
    field => {
      expect(isSameCuration({ ...values, [field]: 'x' }, values)).toBe(false)
    }
  )
})
