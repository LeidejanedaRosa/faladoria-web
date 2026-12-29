/** The two lists every admin catalogue has: what is in force, and what was removed. */
export type ListStatus = 'active' | 'removed'

export const REMOVED_SEARCH = '?situacao=removidas'

/** Reads the list the address asks for (`?situacao=removidas`); anything else is the list in force. */
export const listStatusOf = (searchParams: URLSearchParams): ListStatus =>
  searchParams.get('situacao') === 'removidas' ? 'removed' : 'active'
