import { isApiError } from '@shared/lib/api'
import {
  type MutationFunction,
  type QueryKey,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

export interface ListQuery {
  /** The key every status of the list shares, so one invalidation refetches them all. */
  queryKey: QueryKey
  /** API codes after which the list on screen is out of date. */
  staleCodes: readonly string[]
}

/**
 * A change to one of the admin lists (cities, classifications, places). Every change moves an
 * item between the active and removed lists, or changes it, so the lists are refetched; a
 * refusal that means someone else changed them refetches them too.
 */
export const useListMutation = <TResult, TInput>(
  mutationFn: MutationFunction<TResult, TInput>,
  { queryKey, staleCodes }: ListQuery
) => {
  const queryClient = useQueryClient()
  const refreshLists = () => queryClient.invalidateQueries({ queryKey })

  return useMutation({
    mutationFn,
    onSuccess: refreshLists,
    onError: error => {
      if (isApiError(error) && staleCodes.includes(error.code)) {
        void refreshLists()
      }
    },
  })
}
