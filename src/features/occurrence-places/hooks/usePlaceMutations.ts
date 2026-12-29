import { isApiError } from '@shared/lib/api'
import {
  type MutationFunction,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import {
  createOccurrencePlace,
  reactivateOccurrencePlace,
  removeOccurrencePlace,
  updateOccurrencePlace,
} from '../services/occurrencePlacesApi'
import { STALE_LIST_CODES } from '../utils/placeErrorMessage'
import { PLACES_QUERY_KEY } from './useOccurrencePlaces'

// Every change moves a place between the two lists (or changes it), so the lists are refetched;
// a conflict means someone else changed them, so they are refetched too.
const usePlaceMutation = <TResult, TInput>(
  mutationFn: MutationFunction<TResult, TInput>
) => {
  const queryClient = useQueryClient()
  const refreshLists = () =>
    queryClient.invalidateQueries({ queryKey: PLACES_QUERY_KEY })

  return useMutation({
    mutationFn,
    onSuccess: refreshLists,
    onError: error => {
      if (isApiError(error) && STALE_LIST_CODES.includes(error.code)) {
        void refreshLists()
      }
    },
  })
}

export const useCreatePlace = () => usePlaceMutation(createOccurrencePlace)

export const useUpdatePlace = () => usePlaceMutation(updateOccurrencePlace)

export const useRemovePlace = () => usePlaceMutation(removeOccurrencePlace)

export const useReactivatePlace = () =>
  usePlaceMutation(reactivateOccurrencePlace)
