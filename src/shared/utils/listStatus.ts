/** The two lists every admin catalogue has: what is in force, and what was removed. */
export type ListStatus = 'active' | 'removed'

const PARAM = 'situacao'
const REMOVED = 'removidas'

/** Reads the list the address asks for (`?situacao=removidas`); anything else is the list in force. */
export const listStatusOf = (searchParams: URLSearchParams): ListStatus =>
  searchParams.get(PARAM) === REMOVED ? 'removed' : 'active'

/** The address of the other list, keeping what else it says (e.g. the city being shown). */
export const searchWithStatus = (
  searchParams: URLSearchParams,
  status: ListStatus
) => {
  const next = new URLSearchParams(searchParams)
  if (status === 'removed') next.set(PARAM, REMOVED)
  else next.delete(PARAM)
  const search = next.toString()
  return search ? `?${search}` : ''
}
