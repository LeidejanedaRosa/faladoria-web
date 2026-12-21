import { PANEL_ROUTES } from '@shared/data/routes'

/** The drawer of one case, over the list. */
export const complaintRoute = (id: string) =>
  `${PANEL_ROUTES.complaints}/${encodeURIComponent(id)}`
