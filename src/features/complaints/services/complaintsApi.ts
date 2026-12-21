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
  /** Something new: for the team, a message nobody has read; for a manager, an update to the case
   * they have not opened yet. */
  isUnread?: boolean
}

/** Who is looking: the manager gets fewer fields, and other words. */
export interface ComplaintViewer {
  id: string
  role: 'admin' | 'assistant' | 'manager'
}

export interface TimelineEntry {
  kind: string
  description: string
  occurredAt: string
}

/** One complaint opened (docs/API.md, 6.2). The manager gets no phone, message or informed city. */
export interface ComplaintDetail extends ComplaintSummary {
  phone?: string
  /** The person kept the name from the manager, then agreed to share it. */
  identitySharedWithManager?: boolean
  curatedData?: Place & {
    title: string
    description: string
    category?: string
    occurrencePlace?: string
  }
  /** Oldest first. */
  timeline: TimelineEntry[]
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

export const fetchComplaint = (id: string, signal?: AbortSignal) =>
  apiRequest<ComplaintDetail>(`/api/complaints/${encodeURIComponent(id)}`, {
    signal,
  })
