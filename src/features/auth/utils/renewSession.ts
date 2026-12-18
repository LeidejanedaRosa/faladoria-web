import type { QueryClient } from '@tanstack/react-query'

import { SESSION_QUERY_KEY } from '../hooks/useSession'

/**
 * After any sign-in: drops what the previous person left in the cache, then re-reads the session.
 * Signing out already clears it, but a session that expires by itself does not.
 * The session entry stays: the guard observes it, and only an observed query is re-read.
 */
export const renewSession = (queryClient: QueryClient) => {
  queryClient.removeQueries({
    predicate: ({ queryKey }) => queryKey[0] !== SESSION_QUERY_KEY[0],
  })
  return queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
}
