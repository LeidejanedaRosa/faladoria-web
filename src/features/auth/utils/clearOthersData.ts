import type { QueryClient } from '@tanstack/react-query'

import { SESSION_QUERY_KEY } from '../data/sessionQueryKey'

/** Drops every cached answer but the session itself, which the guard observes and must re-read. */
export const clearOthersData = (queryClient: QueryClient) =>
  queryClient.removeQueries({
    predicate: ({ queryKey }) => queryKey[0] !== SESSION_QUERY_KEY[0],
  })
