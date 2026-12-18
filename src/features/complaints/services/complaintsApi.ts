import { apiRequest } from '@shared/lib/api'

export type ComplaintStatus =
  | 'open'
  | 'rejected'
  | 'inReview'
  | 'inProgress'
  | 'resolved'
  | 'unresolved'
  | 'outOfServiceArea'

interface Place {
  city: string
  state: string
}

/**
 * One complaint in a list. The team (admin, assistant) gets every field; the manager only id,
 * status, receivedAt, the assignee and the curated data, and the name when allowed to see it
 * (docs/API.md, 6.1).
 */
export interface ComplaintSummary {
  id: string
  status: ComplaintStatus
  receivedAt: string
  contactName?: string
  assignedTo?: string
  assignedToName?: string
  curatedData?: Place & { title: string }
  rawMessage?: string
  informedLocation?: Place
  /** The person did not allow the name to reach the manager. */
  isAnonymous?: boolean
  /** The person wrote and nobody on the team has read it yet. Team only. */
  isUnread?: boolean
}

export interface ComplaintsPage {
  complaints: ComplaintSummary[]
  /** Missing on the last page. */
  nextCursor?: string
}

/** The complaints in the given statuses, newest first, within the caller's role and cities. */
export const fetchComplaints = (
  statuses: readonly ComplaintStatus[],
  cursor: string | undefined,
  signal?: AbortSignal
) =>
  apiRequest<ComplaintsPage>('/api/complaints', {
    query: { status: statuses, cursor },
    signal,
  })
