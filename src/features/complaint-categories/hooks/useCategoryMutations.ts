import { isApiError } from '@shared/lib/api'
import {
  type MutationFunction,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import {
  createCategory,
  reactivateCategory,
  removeCategory,
  renameCategory,
} from '../services/categoriesApi'
import { STALE_LIST_CODES } from '../utils/categoryErrorMessage'
import { CATEGORIES_QUERY_KEY } from './useCategories'

// Every change moves a classification between the two lists (or renames it), so both are
// refetched; a conflict means someone else changed the list, so it is refetched too.
const useCategoryMutation = <TResult, TInput>(
  mutationFn: MutationFunction<TResult, TInput>
) => {
  const queryClient = useQueryClient()
  const refreshLists = () =>
    queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY })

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

export const useCreateCategory = () => useCategoryMutation(createCategory)

export const useRenameCategory = () => useCategoryMutation(renameCategory)

export const useRemoveCategory = () => useCategoryMutation(removeCategory)

export const useReactivateCategory = () =>
  useCategoryMutation(reactivateCategory)
