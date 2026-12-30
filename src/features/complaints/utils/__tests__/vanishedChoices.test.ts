import { describe, expect, it } from 'vitest'

import { vanishedChoices } from '../vanishedChoices'

const CHOSEN = {
  cityKey: 'MG/Varginha',
  categoryId: 'cat_medicine',
  occurrencePlaceId: 'place_regional',
}

const LISTS = {
  cities: [{ city: 'Varginha', state: 'MG' }],
  categoryIds: ['cat_medicine', 'cat_waiting'],
  placeIds: ['place_regional'],
}

describe('vanishedChoices', () => {
  it('should find nothing when every choice is still in its list', () => {
    expect(vanishedChoices(CHOSEN, LISTS)).toEqual([])
  })

  it('should name, in the form order, each choice its reloaded list no longer has', () => {
    expect(
      vanishedChoices(CHOSEN, {
        cities: [],
        categoryIds: ['cat_waiting'],
        placeIds: [],
      })
    ).toEqual(['cityKey', 'categoryId', 'occurrencePlaceId'])
  })

  it('should count a choice as gone when its list is not there', () => {
    expect(vanishedChoices(CHOSEN, { ...LISTS, placeIds: undefined })).toEqual([
      'occurrencePlaceId',
    ])
  })
})
