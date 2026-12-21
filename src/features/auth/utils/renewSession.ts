import type { QueryClient } from '@tanstack/react-query'

import { SESSION_QUERY_KEY } from '../data/sessionQueryKey'
import { clearOthersData } from './clearOthersData'

/**
 * After any sign-in: drops what the previous person left in the cache, then re-reads the session.
 * Signing out already clears it, but a session that expires by itself does not.
 */
export const renewSession = (queryClient: QueryClient) => {
  clearOthersData(queryClient)
  return queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
}
