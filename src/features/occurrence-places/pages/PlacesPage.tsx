import { useMemo } from 'react'

import { useServiceAreas } from '@features/service-areas'
import { LoadError, SelectField } from '@shared/components/ui'
import { PANEL_ROUTES } from '@shared/data/routes'
import { useDocumentMeta } from '@shared/hooks/useDocumentMeta'
import { useRecoveryFocus } from '@shared/hooks/useRecoveryFocus'
import { Link } from 'react-router-dom'

import { CityPlaces } from '../components/CityPlaces'
import { cityLabel, PLACES_CONTENT } from '../data/placesContent'
import { cityKey, useSelectedCity } from '../hooks/useSelectedCity'
import type { PlaceCity } from '../services/occurrencePlacesApi'

const content = PLACES_CONTENT

const NoServedCities = () => (
  <p className='rounded-xl border border-amber-300 bg-amber-50 p-5 text-base text-amber-900'>
    {content.city.none}{' '}
    <Link
      to={PANEL_ROUTES.serviceAreas}
      className='font-semibold underline underline-offset-4'
    >
      {content.city.noneLink}
    </Link>
    .
  </p>
)

const CityChoice = ({ cities }: { cities: readonly PlaceCity[] }) => {
  const { selected, select } = useSelectedCity(cities)
  if (!selected) return <NoServedCities />

  return (
    <>
      <SelectField
        label={content.city.label}
        value={cityKey(selected)}
        onChange={event => select(event.target.value)}
        className='max-w-sm'
      >
        {cities.map(city => (
          <option key={cityKey(city)} value={cityKey(city)}>
            {cityLabel(city)}
          </option>
        ))}
      </SelectField>
      <CityPlaces key={cityKey(selected)} city={selected} />
    </>
  )
}

const byCityName = (a: PlaceCity, b: PlaceCity) =>
  a.city.localeCompare(b.city, 'pt-BR') || a.state.localeCompare(b.state)

export const PlacesPage = () => {
  useDocumentMeta({ title: content.metaTitle, robots: 'noindex, nofollow' })
  const { data, isPending, isError, refetch } = useServiceAreas('active')
  const { targetRef, isRetrying, retry } =
    useRecoveryFocus<HTMLDivElement>(refetch)
  const cities = useMemo(() => data && [...data].sort(byCityName), [data])

  const body = () => {
    if (isRetrying || isError) {
      return (
        <LoadError
          message={content.city.loadError}
          isRetrying={isRetrying}
          onRetry={() => void retry()}
        />
      )
    }
    if (isPending || !cities) {
      return (
        <output className='text-base text-slate-600'>
          {content.city.loading}
        </output>
      )
    }
    return (
      <div
        ref={targetRef}
        tabIndex={-1}
        className='flex flex-col gap-8 focus:outline-none'
      >
        <CityChoice cities={cities} />
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-8'>
      <header className='flex flex-col gap-2'>
        <h1 className='text-2xl font-bold text-slate-900 sm:text-3xl'>
          {content.title}
        </h1>
        <p className='max-w-3xl text-base text-slate-600'>{content.intro}</p>
      </header>
      {body()}
    </div>
  )
}
