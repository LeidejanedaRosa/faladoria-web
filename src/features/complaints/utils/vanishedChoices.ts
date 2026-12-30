import type { PublishValues } from '../schemas/moderationSchemas'
import type { ServedCity } from '../services/complaintsApi'
import { cityOfKey } from './cityKey'

type Choice = 'cityKey' | 'categoryId' | 'occurrencePlaceId'

interface CurrentLists {
  cities: readonly ServedCity[]
  categoryIds: readonly string[] | undefined
  placeIds: readonly string[] | undefined
}

/**
 * The choices no longer in their list, in the form's order. A list that reloads without the chosen
 * option makes its select show nothing, but fires no change: the form still holds the old value,
 * and would send a city, classification or place that is gone.
 */
export const vanishedChoices = (
  values: Pick<PublishValues, Choice>,
  { cities, categoryIds, placeIds }: CurrentLists
): Choice[] => {
  const found: Record<Choice, boolean> = {
    cityKey: cityOfKey(cities, values.cityKey) !== undefined,
    categoryId: categoryIds?.includes(values.categoryId) ?? false,
    occurrencePlaceId: placeIds?.includes(values.occurrencePlaceId) ?? false,
  }
  return (Object.keys(found) as Choice[]).filter(choice => !found[choice])
}
