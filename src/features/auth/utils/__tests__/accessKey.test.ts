import { buildSessionUser } from '@/test/fixtures/session'

import { describe, expect, it } from 'vitest'

import { accessKey } from '../accessKey'

const VARGINHA = { city: 'Varginha', state: 'MG' }
const ALFENAS = { city: 'Alfenas', state: 'MG' }

describe('accessKey', () => {
  it('ignores the order of the cities: the access is the same', () => {
    expect(
      accessKey(buildSessionUser({ assignedCities: [VARGINHA, ALFENAS] }))
    ).toBe(accessKey(buildSessionUser({ assignedCities: [ALFENAS, VARGINHA] })))
  })

  it('tells apart cities with the same name in different states', () => {
    expect(
      accessKey(buildSessionUser({ assignedCities: [VARGINHA] }))
    ).not.toBe(
      accessKey(
        buildSessionUser({ assignedCities: [{ ...VARGINHA, state: 'SP' }] })
      )
    )
  })
})
