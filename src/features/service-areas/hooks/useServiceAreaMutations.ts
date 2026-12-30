import { useListMutation } from '@shared/hooks/useListMutation'
import type { MutationFunction } from '@tanstack/react-query'

import {
  createServiceArea,
  reactivateServiceArea,
  removeServiceArea,
  updateServiceAreaLocation,
} from '../services/serviceAreasApi'
import { STALE_LIST_CODES } from '../utils/serviceAreaErrorMessage'
import { SERVICE_AREAS_QUERY_KEY } from './useServiceAreas'

const useServiceAreaMutation = <TResult, TInput>(
  mutationFn: MutationFunction<TResult, TInput>
) =>
  useListMutation(mutationFn, {
    queryKey: SERVICE_AREAS_QUERY_KEY,
    staleCodes: STALE_LIST_CODES,
  })

export const useCreateServiceArea = () =>
  useServiceAreaMutation(createServiceArea)

export const useUpdateServiceAreaLocation = () =>
  useServiceAreaMutation(updateServiceAreaLocation)

export const useRemoveServiceArea = () =>
  useServiceAreaMutation(removeServiceArea)

export const useReactivateServiceArea = () =>
  useServiceAreaMutation(reactivateServiceArea)
