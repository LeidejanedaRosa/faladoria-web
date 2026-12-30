// The public API of the feature: other features import from here, never from its folders.
export { PLACE_TYPE_LABELS } from './data/placesContent'
export { useOccurrencePlaces } from './hooks/useOccurrencePlaces'
export type { OccurrencePlace, PlaceCity } from './services/occurrencePlacesApi'
