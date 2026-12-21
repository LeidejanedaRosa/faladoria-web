import { OPENED_FROM_LIST } from '@shared/hooks/useCloseToList'
import { cn } from '@shared/utils/cn'
import { Link, useLocation } from 'react-router-dom'

import { complaintRoute } from '../data/complaintRoutes'
import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import type { ComplaintSummary } from '../services/complaintsApi'
import { assigneeOf, placeOf, titleOf } from '../utils/describeComplaint'
import { formatReceivedAt } from '../utils/formatReceivedAt'
import { COMPLAINT_COLUMNS } from './complaintColumns'
import { ComplaintStatusBadge } from './ComplaintStatusBadge'

const { columns, ...content } = COMPLAINTS_CONTENT

interface ComplaintItemProps {
  complaint: ComplaintSummary
  viewerId: string
  isManager: boolean
  /** A folder with more than one status ("Concluídas") says which one each case is in. */
  showStatus: boolean
}

type HeadingProps = Omit<ComplaintItemProps, 'viewerId'>

const NoveltyBadge = ({ isManager }: { isManager: boolean }) => (
  <span className='inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-800'>
    <span aria-hidden='true' className='size-1.5 rounded-full bg-red-600' />
    {isManager ? content.newUpdate : content.newMessage}
  </span>
)

const ComplaintHeading = ({
  complaint,
  isManager,
  showStatus,
}: HeadingProps) => {
  // The open folder rides along: closing the drawer brings the same one back.
  const { search } = useLocation()
  // New for the team: a case waiting for moderation, or a message nobody has read.
  const needsAttention = complaint.isUnread || complaint.status === 'open'

  return (
    <div className='flex min-w-0 flex-col gap-1.5'>
      {(complaint.isUnread || showStatus) && (
        <p className='flex flex-wrap items-center gap-2'>
          {complaint.isUnread && <NoveltyBadge isManager={isManager} />}
          {showStatus && <ComplaintStatusBadge status={complaint.status} />}
        </p>
      )}
      <p
        className={cn(
          'text-base break-words text-slate-900',
          needsAttention ? 'font-bold' : 'font-medium'
        )}
      >
        {/* after: the link covers the whole row, so a click anywhere on it opens the case. */}
        <Link
          to={{ pathname: complaintRoute(complaint.id), search }}
          state={OPENED_FROM_LIST}
          className='after:focus-visible:outline-purple-medium group-hover:text-purple-dark outline-none after:absolute after:inset-0 after:focus-visible:outline-2 after:focus-visible:-outline-offset-2'
        >
          {titleOf(complaint)}
        </Link>
      </p>
      {!isManager && (
        <p className='text-sm text-slate-600'>
          {complaint.contactName ?? content.noName}
          {complaint.isAnonymous && ` · ${content.nameNotShared}`}
        </p>
      )}
    </div>
  )
}

/**
 * One case: a card on the phone, a row of columns from `lg` up. Each value keeps its label (dt):
 * visible on the phone, read by screen readers everywhere; the desktop shows the header.
 */
export const ComplaintItem = ({
  complaint,
  viewerId,
  isManager,
  showStatus,
}: ComplaintItemProps) => {
  return (
    // tabIndex -1: "load more" sends focus to the first new case. The ring shows where it landed.
    <li
      tabIndex={-1}
      className={cn(
        'focus-visible:outline-purple-medium focus-visible:outline-2 focus-visible:-outline-offset-2',
        'group relative flex flex-col gap-3 border-b border-slate-100 p-4 last:border-b-0 hover:bg-slate-50 sm:px-5',
        COMPLAINT_COLUMNS
      )}
    >
      <ComplaintHeading
        complaint={complaint}
        isManager={isManager}
        showStatus={showStatus}
      />
      <dl className='flex flex-col gap-2 lg:col-span-3 lg:grid lg:grid-cols-subgrid lg:items-center lg:gap-4'>
        <div className='flex items-baseline gap-2 lg:block'>
          <dt className='text-sm text-slate-600 lg:sr-only'>{columns.city}:</dt>
          <dd className='text-base text-slate-800'>{placeOf(complaint)}</dd>
        </div>
        <div className='flex items-baseline gap-2 lg:block'>
          <dt className='text-sm text-slate-600 lg:sr-only'>
            {isManager ? columns.sentBy : columns.assignee}:
          </dt>
          <dd className='text-base text-slate-800'>
            {isManager
              ? content.faladoriaTeam
              : assigneeOf(complaint, viewerId)}
          </dd>
        </div>
        <div className='flex items-baseline gap-2 lg:block'>
          <dt className='text-sm text-slate-600 lg:sr-only'>
            {columns.receivedAt}:
          </dt>
          <dd className='text-base text-slate-600 tabular-nums'>
            <time dateTime={complaint.receivedAt}>
              {formatReceivedAt(complaint.receivedAt)}
            </time>
          </dd>
        </div>
      </dl>
    </li>
  )
}
