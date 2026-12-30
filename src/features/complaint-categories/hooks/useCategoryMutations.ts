import { useListMutation } from '@shared/hooks/useListMutation'
import type { MutationFunction } from '@tanstack/react-query'

import {
  createCategory,
  reactivateCategory,
  removeCategory,
  renameCategory,
} from '../services/categoriesApi'
import { STALE_LIST_CODES } from '../utils/categoryErrorMessage'
import { CATEGORIES_QUERY_KEY } from './useCategories'

const useCategoryMutation = <TResult, TInput>(
  mutationFn: MutationFunction<TResult, TInput>
) =>
  useListMutation(mutationFn, {
    queryKey: CATEGORIES_QUERY_KEY,
    staleCodes: STALE_LIST_CODES,
  })

export const useCreateCategory = () => useCategoryMutation(createCategory)

export const useRenameCategory = () => useCategoryMutation(renameCategory)

export const useRemoveCategory = () => useCategoryMutation(removeCategory)

export const useReactivateCategory = () =>
  useCategoryMutation(reactivateCategory)
