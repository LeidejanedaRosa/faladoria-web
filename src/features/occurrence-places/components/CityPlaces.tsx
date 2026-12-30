import { FormAlert, StatusFilter, StatusMessage } from '@shared/components/ui'
import { listStatusOf } from '@shared/utils/listStatus'
import { useSearchParams } from 'react-router-dom'

import { cityLabel, PLACES_CONTENT } from '../data/placesContent'
import { useOccurrencePlaces } from '../hooks/useOccurrencePlaces'
import { usePlaceActions } from '../hooks/usePlaceActions'
import type { PlaceCity } from '../services/occurrencePlacesApi'
import { placeErrorMessage } from '../utils/placeErrorMessage'
import { AddPlaceForm } from './forms/AddPlaceForm'
import { PlaceList } from './PlaceList'
import { RemovePlaceDialog } from './RemovePlaceDialog'

const { add, list } = PLACES_CONTENT

/** Adding and listing the places of one city. The page remounts it when the city changes, so
 * nothing typed or announced for one city shows up on another. */
export const CityPlaces = ({ city }: { city: PlaceCity }) => {
  const [searchParams] = useSearchParams()
  const status = listStatusOf(searchParams)
  // Only for the counts in the filter: the list reads the same cache.
  const active = useOccurrencePlaces(city, 'active')
  const removed = useOccurrencePlaces(city, 'removed')
  const { announcement, announce, listHeadingRef, removal, reactivation } =
    usePlaceActions()
  const label = cityLabel(city)

  return (
    <>
      <StatusMessage message={announcement} />

      <section aria-labelledby='add-place' className='flex flex-col gap-4'>
        <h2 id='add-place' className='text-lg font-semibold text-slate-900'>
          {add.heading(label)}
        </h2>
        <div className='rounded-xl border border-slate-200 bg-white p-4 sm:p-5'>
          <AddPlaceForm city={city} onAdded={announce} />
        </div>
      </section>

      <section aria-labelledby='place-list' className='flex flex-col gap-4'>
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <h2
            ref={listHeadingRef}
            id='place-list'
            tabIndex={-1}
            className='text-lg font-semibold text-slate-900 focus:outline-none'
          >
            {list.heading(label)}
          </h2>
          <StatusFilter
            label={list.tabsLabel}
            labels={list}
            current={status}
            counts={{
              active: active.data?.length,
              removed: removed.data?.length,
            }}
          />
        </div>
        <FormAlert message={placeErrorMessage(reactivation.error)} />
        <PlaceList
          key={status}
          city={city}
          status={status}
          onAnnounce={announce}
          onRemove={removal.open}
          onReactivate={reactivation.run}
          reactivatingId={reactivation.pendingId}
        />
      </section>

      <RemovePlaceDialog
        place={removal.target}
        isRemoving={removal.isPending}
        error={placeErrorMessage(removal.error)}
        onConfirm={removal.confirm}
        onCancel={removal.cancel}
        returnFocusRef={removal.returnFocusRef}
      />
    </>
  )
}
