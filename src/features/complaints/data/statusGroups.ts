import type { ComplaintStatus } from '../services/complaintsApi'

export type StatusGroupId = 'open' | 'review' | 'progress' | 'done' | 'closed'

export interface StatusGroup {
  id: StatusGroupId
  /** How the group appears in the address: ?situacao=em-aberto. */
  slug: string
  label: string
  statuses: readonly ComplaintStatus[]
}

/**
 * One folder tab per group, in the order a case moves through them (prototype approved on
 * 2026-11-05). Resolved and unresolved share "Concluídas"; rejected and out of the service area
 * share "Encerradas".
 */
export const STATUS_GROUPS: readonly StatusGroup[] = [
  { id: 'open', slug: 'em-aberto', label: 'Em aberto', statuses: ['open'] },
  {
    id: 'review',
    slug: 'em-analise',
    label: 'Em análise',
    statuses: ['inReview'],
  },
  {
    id: 'progress',
    slug: 'em-andamento',
    label: 'Em andamento',
    statuses: ['inProgress'],
  },
  {
    id: 'done',
    slug: 'concluidas',
    label: 'Concluídas',
    statuses: ['resolved', 'unresolved'],
  },
  {
    id: 'closed',
    slug: 'encerradas',
    label: 'Encerradas',
    statuses: ['rejected', 'outOfServiceArea'],
  },
]

/** The manager never sees a case before it is published, nor one closed without publishing. */
const HIDDEN_FROM_MANAGER: readonly StatusGroupId[] = ['open', 'closed']

export const groupsFor = (role: 'admin' | 'assistant' | 'manager') =>
  role === 'manager'
    ? STATUS_GROUPS.filter(group => !HIDDEN_FROM_MANAGER.includes(group.id))
    : STATUS_GROUPS

/** Still being worked on (docs/API.md, 6.3): who has the case matters only while it is one of these. */
export const ONGOING_STATUSES: readonly ComplaintStatus[] = [
  'open',
  'inReview',
  'inProgress',
  'unresolved',
]

/** Where a status change can take a case (docs/API.md, 7.3). */
export type StatusTarget = Extract<
  ComplaintStatus,
  'inProgress' | 'unresolved' | 'resolved'
>

export const STATUS_TARGETS: readonly StatusTarget[] = [
  'inProgress',
  'unresolved',
  'resolved',
]

/** The backend's table, copied to offer only what it accepts: the API still has the last word
 * (409 INVALID_COMPLAINT_TRANSITION), so a drift here shows one choice too many, never a wrong
 * status saved. */
export const NEXT_STATUSES: Readonly<
  Record<ComplaintStatus, readonly StatusTarget[]>
> = {
  open: [],
  inReview: ['inProgress', 'unresolved'],
  inProgress: ['unresolved', 'resolved'],
  unresolved: ['inProgress', 'resolved'],
  resolved: [],
  rejected: [],
  outOfServiceArea: [],
}
