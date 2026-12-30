import { useListMutation } from '@shared/hooks/useListMutation'
import type { MutationFunction } from '@tanstack/react-query'

import {
  createOccurrencePlace,
  reactivateOccurrencePlace,
  removeOccurrencePlace,
  updateOccurrencePlace,
} from '../services/occurrencePlacesApi'
import { STALE_LIST_CODES } from '../utils/placeErrorMessage'
import { PLACES_QUERY_KEY } from './useOccurrencePlaces'

const usePlaceMutation = <TResult, TInput>(
  mutationFn: MutationFunction<TResult, TInput>
) =>
  useListMutation(mutationFn, {
    queryKey: PLACES_QUERY_KEY,
    staleCodes: STALE_LIST_CODES,
  })

export const useCreatePlace = () => usePlaceMutation(createOccurrencePlace)

export const useUpdatePlace = () => usePlaceMutation(updateOccurrencePlace)

export const useRemovePlace = () => usePlaceMutation(removeOccurrencePlace)

export const useReactivatePlace = () =>
  usePlaceMutation(reactivateOccurrencePlace)
