import { useSearchParams } from 'react-router-dom'

import type { PlaceCity } from '../services/occurrencePlacesApi'

const PARAMS = { state: 'estado', city: 'cidade' } as const

/** One value per city for the picker: two states can have a city with the same name. */
export const cityKey = ({ state, city }: PlaceCity) => `${state}/${city}`

/**
 * The city in the address (`?estado=MG&cidade=Varginha`), so a reload or a shared link opens the
 * same list. An address with no city, or one no longer served, shows the first served city.
 */
export const useSelectedCity = (cities: readonly PlaceCity[]) => {
  const [searchParams, setSearchParams] = useSearchParams()
  const state = searchParams.get(PARAMS.state)
  const city = searchParams.get(PARAMS.city)
  const selected =
    cities.find(item => item.state === state && item.city === city) ?? cities[0]

  const select = (key: string) => {
    const next = cities.find(item => cityKey(item) === key)
    if (!next) return
    setSearchParams(
      params => {
        params.set(PARAMS.state, next.state)
        params.set(PARAMS.city, next.city)
        return params
      },
      { replace: true }
    )
  }

  return { selected, select }
}
