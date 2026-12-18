import { useSearchParams } from 'react-router-dom'

import type { StatusGroup } from '../data/statusGroups'

const PARAM = 'situacao'

/**
 * The open folder lives in the address, so reloading, Back and a shared link land on it. An
 * unknown or missing value opens the first folder the role can see.
 */
export const useStatusTab = (groups: readonly StatusGroup[]) => {
  const [params, setParams] = useSearchParams()
  const slug = params.get(PARAM)
  const active = groups.find(group => group.slug === slug) ?? groups[0]

  const select = (group: StatusGroup) =>
    setParams(
      current => {
        const next = new URLSearchParams(current)
        next.set(PARAM, group.slug)
        return next
      },
      // Switching folders replaces the entry: Back leaves the list instead of walking the tabs.
      { replace: true }
    )

  return { active, select }
}
