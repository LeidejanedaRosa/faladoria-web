import { useListActions } from '@shared/hooks/useListActions'

import { PLACES_CONTENT } from '../data/placesContent'
import type { OccurrencePlace } from '../services/occurrencePlacesApi'
import { STALE_LIST_CODES } from '../utils/placeErrorMessage'
import { useReactivatePlace, useRemovePlace } from './usePlaceMutations'

const { removeDialog, row } = PLACES_CONTENT

export const usePlaceActions = () =>
  useListActions<OccurrencePlace>({
    remove: useRemovePlace(),
    reactivate: useReactivatePlace(),
    removedMessage: ({ name }) => removeDialog.removed(name),
    reactivatedMessage: ({ name }) => row.reactivated(name),
    staleCodes: STALE_LIST_CODES,
  })
