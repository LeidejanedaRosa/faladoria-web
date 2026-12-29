import type { OccurrencePlace } from '@features/occurrence-places/services/occurrencePlacesApi'

export const buildPlace = (
  overrides: Partial<OccurrencePlace> = {}
): OccurrencePlace => ({
  id: 'place_regional',
  name: 'Hospital Regional',
  type: 'hospital',
  neighborhood: 'Centro',
  city: 'Varginha',
  state: 'MG',
  addedAt: '2026-12-12T15:00:00.000Z',
  removedAt: null,
  ...overrides,
})

export const REGIONAL = buildPlace()
export const UBS_VILA_PINTO = buildPlace({
  id: 'place_vila_pinto',
  name: 'UBS Vila Pinto',
  type: 'ubs',
  neighborhood: null,
  addedAt: '2026-12-20T13:00:00.000Z',
})
export const OLD_PHARMACY_REMOVED = buildPlace({
  id: 'place_pharmacy',
  name: 'Farmácia Antiga',
  type: 'pharmacy',
  removedAt: '2026-12-22T18:00:00.000Z',
})
export const ALFENAS_SANTA_CASA = buildPlace({
  id: 'place_santa_casa',
  name: 'Santa Casa de Alfenas',
  city: 'Alfenas',
})
