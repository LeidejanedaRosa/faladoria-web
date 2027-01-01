import { apiRequest } from '@shared/lib/api'

import type { StatusTarget } from '../data/statusGroups'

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

export type AttachmentMediaType = 'image' | 'audio' | 'video' | 'document'

/** A file the person sent (docs/API.md, 6.2). Missing on one stored before F20: it can't be opened. */
export interface AttachmentRef {
  id: string
  mediaType: AttachmentMediaType
}

export interface TimelineEntry {
  kind: string
  /** For a message, its text. */
  description: string
  occurredAt: string
  /** Team entries only: who wrote it. */
  authorName?: string
  /** `citizenAttachment` only. */
  attachment?: AttachmentRef
}

/** Whether free text can reach the person on WhatsApp now (docs/API.md, 6.2). */
export interface CitizenMessaging {
  /** Free text is accepted until then; past it, sending triggers an invitation instead. */
  freeTextWindowClosesAt: string
  /** An invitation went out and the person has not answered it yet. */
  hasPendingInvite: boolean
}

/** One complaint opened (docs/API.md, 6.2). The manager gets no phone, message or informed city. */
export interface ComplaintDetail extends ComplaintSummary {
  phone?: string
  /** The person kept the name from the manager, then agreed to share it. */
  identitySharedWithManager?: boolean
  curatedData?: Place & {
    title: string
    description: string
    categoryId?: string
    category?: string
    occurrencePlaceId?: string
    occurrencePlace?: string
  }
  /** Oldest first. */
  timeline: TimelineEntry[]
  /** The latest news this answer shows; sent back unchanged when marking it read or replying. */
  seenUntil?: string
  /** Team only. */
  citizenMessaging?: CitizenMessaging
  /** Manager only: on a case in secrecy, what they write on a status change is not published,
   * and the public board gets a standard text instead (docs/API.md, 7.3). */
  publicMessageHandling?: 'publishedAsWritten' | 'replacedByStandardText'
}

export interface ComplaintsPage {
  complaints: ComplaintSummary[]
  /** Missing on the last page. */
  nextCursor?: string
}

/** What the list can be narrowed to (docs/API.md, 6.1). The API only narrows: the role's
 * statuses and cities still apply. `city` goes only with its `state`. */
export interface ComplaintListFilter {
  state?: string
  city?: string
  assignment?: 'mine' | 'unassigned'
  assignedTo?: string
}

/** The complaints in the given statuses, newest first, within the caller's role and cities. */
export const fetchComplaints = (
  statuses: readonly ComplaintStatus[],
  filter: ComplaintListFilter,
  cursor: string | undefined,
  signal?: AbortSignal
) =>
  apiRequest<ComplaintsPage>('/api/complaints', {
    query: { status: statuses, ...filter, cursor },
    signal,
  })

export const fetchComplaint = (id: string, signal?: AbortSignal) =>
  apiRequest<ComplaintDetail>(`/api/complaints/${encodeURIComponent(id)}`, {
    signal,
  })

/** Marks what the given detail showed as read: news that came after it stays unread (6.2, 7.7). */
export const markComplaintRead = (complaintId: string, seenUntil?: string) =>
  apiRequest<void>('/api/complaints/read', {
    method: 'POST',
    body: { complaintId, seenUntil },
  })

export interface NewMessage {
  complaintId: string
  text: string
  /** The detail's, unchanged: replying also marks as read what the screen showed. */
  seenUntil?: string
}

/** `pending` (202): the person got it, and it reaches the conversation in a few minutes. */
export type MessageSent = { timelineRecord: 'pending' } | undefined

/** Sends free text to the person on WhatsApp (docs/API.md, 7.6). */
export const sendComplaintMessage = (message: NewMessage) =>
  apiRequest<MessageSent>('/api/complaints/messages', {
    method: 'POST',
    body: message,
  })

/** Invites the person back once the 24-hour window closed, with no text to send (7.8). The same
 * `pending` (202) as a message: it went out, and reaches the conversation in a few minutes. */
export const sendInvite = (complaintId: string, seenUntil?: string) =>
  apiRequest<MessageSent>('/api/complaints/invite', {
    method: 'POST',
    body: { complaintId, seenUntil },
  })

/** A signed link to one file, valid for 5 minutes (docs/API.md, 7.9). */
export interface AttachmentLink {
  url: string
  expiresAt: string
  mediaType: AttachmentMediaType
}

/** A POST, not a GET: each opening goes to the staff action log. */
export const openAttachment = (complaintId: string, attachmentId: string) =>
  apiRequest<AttachmentLink>('/api/complaints/attachments/access', {
    method: 'POST',
    body: { complaintId, attachmentId },
  })

/** A city the Faladoria serves, from the public route every role reads (docs/API.md, 5). */
export interface ServedCity {
  city: string
  state: string
}

export const fetchServedCities = (signal?: AbortSignal) =>
  apiRequest<{ serviceAreas: ServedCity[] }>('/api/public/service-areas', {
    signal,
  }).then(({ serviceAreas }) => serviceAreas)

/** What moderation writes for the public board and the managers (docs/API.md, 7.1). */
export interface CuratedData extends ServedCity {
  title: string
  description: string
  categoryId: string
  occurrencePlaceId: string
}

/** Publishes an open case: `open` → `inReview`. */
export const approveComplaint = (
  complaintId: string,
  curatedData: CuratedData
) =>
  apiRequest<void>('/api/complaints/approve', {
    method: 'POST',
    body: { complaintId, curatedData },
  })

/** Corrects a published case's curation, whole, in any status; the status stays (docs/API.md,
 * 7.1). Sending the same curation again changes nothing. */
export const updateCuratedData = (
  complaintId: string,
  curatedData: CuratedData
) =>
  apiRequest<void>('/api/complaints/update-curated-data', {
    method: 'POST',
    body: { complaintId, curatedData },
  })

/** Turns an open case down: `open` → `rejected`. The reason stays with the team. */
export const rejectComplaint = (complaintId: string, reason: string) =>
  apiRequest<void>('/api/complaints/reject', {
    method: 'POST',
    body: { complaintId, reason },
  })

/** The person calling takes a case nobody has (docs/API.md, 7.2). */
export const claimComplaint = (complaintId: string) =>
  apiRequest<void>('/api/complaints/claim', {
    method: 'POST',
    body: { complaintId },
  })

/** The admin hands the case to an assistant who serves its city; she gets a notification. */
export const reassignComplaint = (complaintId: string, assigneeId: string) =>
  apiRequest<void>('/api/complaints/reassign', {
    method: 'POST',
    body: { complaintId, assigneeId },
  })

const STATUS_ROUTES: Record<StatusTarget, string> = {
  inProgress: '/api/complaints/start-progress',
  unresolved: '/api/complaints/mark-unresolved',
  resolved: '/api/complaints/resolve',
}

export interface StatusChange {
  target: StatusTarget
  /** Published on the public board. */
  publicMessage: string
  /** For the team and the manager only; left out when blank. */
  internalNote?: string
}

/** Moves a published case on (docs/API.md, 7.3): one route per target, the same body. */
export const changeComplaintStatus = (
  complaintId: string,
  { target, publicMessage, internalNote }: StatusChange
) =>
  apiRequest<void>(STATUS_ROUTES[target], {
    method: 'POST',
    body: { complaintId, publicMessage, internalNote },
  })

/** A note for the team only: never sent to the person, never seen by the manager (7.4). */
export const addInternalNote = (complaintId: string, text: string) =>
  apiRequest<void>('/api/complaints/notes', {
    method: 'POST',
    body: { complaintId, text },
  })

/** The manager may see the name of a person who asked for secrecy: she agreed (7.5). */
export const shareIdentity = (complaintId: string) =>
  apiRequest<void>('/api/complaints/share-identity', {
    method: 'POST',
    body: { complaintId, consentConfirmed: true },
  })

export const revokeIdentitySharing = (complaintId: string) =>
  apiRequest<void>('/api/complaints/revoke-identity-sharing', {
    method: 'POST',
    body: { complaintId },
  })
