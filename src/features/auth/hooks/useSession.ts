import { type QueryClient, useQuery } from '@tanstack/react-query'

import { SESSION_QUERY_KEY } from '../data/sessionQueryKey'
import { getSession, type Session } from '../services/authApi'
import { accessKey } from '../utils/accessKey'
import { clearOthersData } from '../utils/clearOthersData'

const accessOf = (session: Session | null) => session && accessKey(session.user)

/**
 * Reads the session. When it now allows other data than the one in hand (someone signed in or out
 * in another tab, or an admin changed the person's cities), the cache goes first: by the time the
 * screen learns of the new session, nothing from the old one is left to show.
 */
const readSession = async (client: QueryClient, signal: AbortSignal) => {
  const next = await getSession(signal)
  const previous = client.getQueryData<Session | null>(SESSION_QUERY_KEY)
  if (previous !== undefined && accessOf(previous) !== accessOf(next)) {
    clearOthersData(client)
  }
  return next
}

export const useSession = () =>
  useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: ({ client, signal }) => readSession(client, signal),
    // The session is read on every guarded screen; re-reading it on each navigation would
    // only repeat the same answer. Sign-in, sign-out and password change refresh it on purpose.
    staleTime: 5 * 60_000,
    // Coming back to the tab is when it may have changed: the cookie is shared between tabs.
    refetchOnWindowFocus: 'always',
  })
