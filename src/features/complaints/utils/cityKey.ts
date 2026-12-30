import { normalizeForSearch } from '@shared/utils/normalizeForSearch'

import type { ServedCity } from '../services/complaintsApi'

/** One select value for the city and its state: two states may have a city of the same name. */
export const cityKeyOf = ({ city, state }: ServedCity) => `${state}/${city}`

export const cityOfKey = (cities: readonly ServedCity[], key: string) =>
  cities.find(served => cityKeyOf(served) === key)

/** The served city the person named, if any: the bot may have saved it without accents or in
 * capitals ("POCOS DE CALDAS"), while the register keeps "Poços de Caldas". */
export const servedCityOf = (
  cities: readonly ServedCity[],
  informed: ServedCity | undefined
) =>
  informed &&
  cities.find(
    served =>
      served.state === informed.state &&
      normalizeForSearch(served.city) === normalizeForSearch(informed.city)
  )
