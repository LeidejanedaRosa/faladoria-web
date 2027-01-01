import type { ReactNode } from 'react'

import { LoadError } from '@shared/components/ui'

import { MODERATION_CONTENT as content } from '../data/moderationContent'
import { useServedCities } from '../hooks/useServedCities'
import type { ServedCity } from '../services/complaintsApi'

interface ServedCitiesGateProps {
  children: (cities: readonly ServedCity[], refetch: () => void) => ReactNode
}

/** A curation form needs the served cities first. Only a first load that failed stops it: a
 * failed reload keeps its list, and the form with what was typed. */
export const ServedCitiesGate = ({ children }: ServedCitiesGateProps) => {
  const cities = useServedCities()
  if (cities.isPending) {
    return <p className='text-base text-slate-600'>{content.loadingCities}</p>
  }
  if (!cities.data) {
    return (
      <LoadError
        message={content.citiesError}
        isRetrying={cities.isFetching}
        onRetry={() => void cities.refetch()}
      />
    )
  }
  return children(cities.data, () => void cities.refetch())
}
