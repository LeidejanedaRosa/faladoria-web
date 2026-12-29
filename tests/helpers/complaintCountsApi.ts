import type { Page } from '@playwright/test'

import { E2E_API_URL } from './publicBoardApi'

/** The team's numbers: the admin's "Reclamações" folder shows the open ones (2). */
export const TEAM_COUNTS = {
  byStatus: {
    open: 2,
    rejected: 1,
    inReview: 3,
    inProgress: 5,
    resolved: 12,
    unresolved: 1,
    outOfServiceArea: 0,
  },
  unread: 4,
  assignedToMe: 6,
  unassigned: 7,
}

/** Answers /api/complaints/counts, which every page under the admin's folders asks for. Without
 * it the folder shows no number, as it does when the API is down. Matched by path, since the
 * home page narrows the counts to a place (`?state=&city=`). Returns the queries the screen sent. */
export const mockComplaintCounts = async (page: Page) => {
  const asked: string[] = []
  await page.route(
    url =>
      url.href.startsWith(E2E_API_URL) &&
      url.pathname === '/api/complaints/counts',
    route => {
      asked.push(new URL(route.request().url()).search)
      return route.fulfill({ json: TEAM_COUNTS })
    }
  )
  return asked
}
