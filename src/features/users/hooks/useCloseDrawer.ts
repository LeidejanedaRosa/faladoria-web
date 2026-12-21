import { useCloseToList } from '@shared/hooks/useCloseToList'

import { type AccountGroup, GROUP_ROUTES } from '../data/accountGroups'

export { OPENED_FROM_LIST } from '@shared/hooks/useCloseToList'

/** Closes an account's drawer onto its folder's list. */
export const useCloseDrawer = (group: AccountGroup) =>
  useCloseToList(GROUP_ROUTES[group])
