import { PANEL_ROUTES } from '@shared/data/routes'
import { useMatch } from 'react-router-dom'

/** A case's drawer sits over the home, but its address is not under the home's link: the folder and
 * the menu item ask here to stay marked behind it. */
export const useIsComplaintOpen = () =>
  useMatch(`${PANEL_ROUTES.complaints}/:complaintId`) !== null
