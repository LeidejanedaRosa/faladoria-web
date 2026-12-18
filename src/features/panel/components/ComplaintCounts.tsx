import { LoadError } from '@shared/components/ui'
import { useRecoveryFocus } from '@shared/hooks/useRecoveryFocus'

import { PANEL_CONTENT } from '../data/panelContent'
import { useComplaintCounts } from '../hooks/useComplaintCounts'
import {
  isTeamCounts,
  type TeamComplaintCounts,
} from '../services/complaintCounts'
import { COUNT_GRID, CountCard } from './CountCard'
import { CountsSkeleton } from './CountsSkeleton'

const { home } = PANEL_CONTENT
const ACTION_KEYS = ['unread', 'assignedToMe', 'unassigned'] as const

const SectionHeading = ({ id, children }: { id: string; children: string }) => (
  <h2 id={id} className='text-lg font-semibold text-slate-900'>
    {children}
  </h2>
)

const TeamActionCards = ({ counts }: { counts: TeamComplaintCounts }) => (
  <section aria-labelledby='panel-actions' className='flex flex-col gap-4'>
    <SectionHeading id='panel-actions'>{home.actionHeading}</SectionHeading>
    <dl className={COUNT_GRID}>
      <CountCard
        {...home.actionCards.open}
        value={counts.byStatus.open}
        isHighlighted
      />
      {ACTION_KEYS.map(key => (
        <CountCard
          key={key}
          {...home.actionCards[key]}
          value={counts[key]}
          isHighlighted
        />
      ))}
    </dl>
  </section>
)

/** The team's inbox numbers. The manager has no inbox: the page does not mount it for them. */
export const ComplaintCounts = () => {
  const { data, isPending, isError, refetch } = useComplaintCounts()
  const { targetRef, isRetrying, retry } =
    useRecoveryFocus<HTMLDivElement>(refetch)

  if (isRetrying || isError) {
    return (
      <LoadError
        message={home.loadError}
        isRetrying={isRetrying}
        onRetry={() => void retry()}
      />
    )
  }
  if (isPending) return <CountsSkeleton />

  // The page mounts this only for the team; the guard keeps the types honest.
  if (!isTeamCounts(data)) return null

  return (
    <div ref={targetRef} tabIndex={-1}>
      <TeamActionCards counts={data} />
    </div>
  )
}
