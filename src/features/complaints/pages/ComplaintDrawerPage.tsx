import { type ReactNode, useState } from 'react'

import { Drawer, LoadError, Tabs } from '@shared/components/ui'
import { PANEL_ROUTES } from '@shared/data/routes'
import { useCloseToList } from '@shared/hooks/useCloseToList'
import { useDocumentMeta } from '@shared/hooks/useDocumentMeta'
import { useRecoveryFocus } from '@shared/hooks/useRecoveryFocus'
import { isApiError } from '@shared/lib/api'
import { useOutletContext, useParams } from 'react-router-dom'

import { ComplaintConversation } from '../components/ComplaintConversation'
import { ComplaintStatusBadge } from '../components/ComplaintStatusBadge'
import { ComplaintTreatment } from '../components/ComplaintTreatment'
import { ManagerSummary } from '../components/ManagerSummary'
import { TeamSummary } from '../components/TeamSummary'
import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import { MODERATION_CONTENT } from '../data/moderationContent'
import { ONGOING_STATUSES } from '../data/statusGroups'
import { useComplaint } from '../hooks/useComplaint'
import { useMarkAsRead } from '../hooks/useMarkAsRead'
import type {
  ComplaintDetail,
  ComplaintViewer,
} from '../services/complaintsApi'
import { drawerTitleOf, placeOf } from '../utils/describeComplaint'

const { detail: content } = COMPLAINTS_CONTENT

/** The answers that trying again would not change: the case is gone, or in another city. */
const unavailableText = (error: unknown) => {
  if (!isApiError(error)) return undefined
  if (error.status === 404) return content.notFound
  if (error.status === 403) return content.outOfScope
  return undefined
}

const Skeleton = () => (
  <output className='flex flex-col gap-6'>
    <span className='sr-only'>{content.loading}</span>
    <span
      aria-hidden='true'
      className='h-28 w-full animate-pulse rounded-2xl bg-slate-100 motion-reduce:animate-none'
    />
    <span
      aria-hidden='true'
      className='h-12 w-2/3 animate-pulse rounded bg-slate-100 motion-reduce:animate-none'
    />
  </output>
)

/** Whether the case can still be worked on: decided once, so the tab stays after it is done,
 * to say what happened. */
/** Decided when the drawer opens. The team keeps the tab on a resolved case, for the notes and
 * the admin's correction. */
const useHasTreatment = (complaint: ComplaintDetail, isTeam: boolean) =>
  useState(
    ONGOING_STATUSES.includes(complaint.status) ||
      (isTeam && complaint.status === 'resolved')
  )[0]

const treatmentTab = (complaint: ComplaintDetail, viewer: ComplaintViewer) => ({
  id: 'treatment',
  label: MODERATION_CONTENT.tab,
  content: <ComplaintTreatment complaint={complaint} viewer={viewer} />,
})

/** The manager has no Conversa: the news (a new status, a note) is all in the summary. */
const ManagerCase = ({
  complaint,
  viewer,
}: {
  complaint: ComplaintDetail
  viewer: ComplaintViewer
}) => {
  const [shown, setShown] = useState('summary')
  // The news is in the summary: on Tratar it is hidden, and a reload must not mark it read unseen.
  useMarkAsRead(complaint, shown === 'summary')
  const hasTreatment = useHasTreatment(complaint, false)
  return (
    <Tabs
      label={content.tabsLabel}
      onSelect={setShown}
      tabs={[
        {
          id: 'summary',
          label: content.summaryTab,
          content: <ManagerSummary complaint={complaint} />,
        },
        ...(hasTreatment ? [treatmentTab(complaint, viewer)] : []),
      ]}
    />
  )
}

const TeamTabs = ({
  complaint,
  viewer,
}: {
  complaint: ComplaintDetail
  viewer: ComplaintViewer
}) => {
  const [shown, setShown] = useState(
    complaint.isUnread ? 'conversation' : 'summary'
  )
  const hasTreatment = useHasTreatment(complaint, true)
  return (
    <Tabs
      label={content.tabsLabel}
      defaultTabId={shown}
      onSelect={setShown}
      tabs={[
        {
          id: 'summary',
          label: content.summaryTab,
          content: <TeamSummary complaint={complaint} viewerId={viewer.id} />,
        },
        {
          id: 'conversation',
          label: content.conversationTab,
          badge: complaint.isUnread ? content.newBadge : undefined,
          content: (
            <ComplaintConversation
              complaint={complaint}
              isShown={shown === 'conversation'}
            />
          ),
        },
        ...(hasTreatment ? [treatmentTab(complaint, viewer)] : []),
      ]}
    />
  )
}

const Heading = ({ complaint }: { complaint: ComplaintDetail }) => (
  <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
    <ComplaintStatusBadge status={complaint.status} />
    <span className='text-sm text-slate-600'>{placeOf(complaint)}</span>
  </div>
)

/** One case, in a drawer over the list. */
export const ComplaintDrawerPage = () => {
  const { complaintId = '' } = useParams()
  const { user } = useOutletContext<{ user: ComplaintViewer }>()
  const close = useCloseToList(PANEL_ROUTES.root)
  const {
    data: complaint,
    error,
    isPending,
    isError,
    refetch,
  } = useComplaint(complaintId)
  const { targetRef, isRetrying, retry } =
    useRecoveryFocus<HTMLDivElement>(refetch)
  // The tab title stays generic: the browser history must not keep a person's name.
  useDocumentMeta({ title: content.title, robots: 'noindex, nofollow' })

  const shell = (title: string, body: ReactNode) => (
    <Drawer wide title={title} closeLabel={content.close} onClose={close}>
      {body}
    </Drawer>
  )

  const unavailable = isRetrying ? undefined : unavailableText(error)
  if (unavailable) {
    return shell(
      content.unavailableTitle,
      <div ref={targetRef} tabIndex={-1} className='focus:outline-none'>
        <p className='text-base text-slate-600'>{unavailable}</p>
      </div>
    )
  }
  // A failed reload keeps the case it already had: replacing it would drop a reply being written.
  if (isRetrying || (isError && !complaint)) {
    return shell(
      content.title,
      <LoadError
        message={content.loadError}
        isRetrying={isRetrying}
        onRetry={() => void retry()}
      />
    )
  }
  if (isPending) return shell(content.title, <Skeleton />)

  return (
    <Drawer
      wide
      title={drawerTitleOf(complaint)}
      description={<Heading complaint={complaint} />}
      closeLabel={content.close}
      onClose={close}
    >
      <div ref={targetRef} tabIndex={-1} className='focus:outline-none'>
        {/* key: another case starts afresh, so a draft never reaches the wrong person. */}
        {user.role === 'manager' ? (
          <ManagerCase key={complaint.id} complaint={complaint} viewer={user} />
        ) : (
          <TeamTabs key={complaint.id} complaint={complaint} viewer={user} />
        )}
      </div>
    </Drawer>
  )
}
