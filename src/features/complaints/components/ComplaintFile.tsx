import { useId, useMemo } from 'react'

import { cn } from '@shared/utils/cn'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import { groupsFor, type StatusGroup } from '../data/statusGroups'
import { useStatusTab } from '../hooks/useStatusTab'
import type { ComplaintStatus } from '../services/complaintsApi'
import { ComplaintList } from './ComplaintList'
import { StatusTabs } from './StatusTabs'

interface ComplaintFileProps {
  viewer: { id: string; role: 'admin' | 'assistant' | 'manager' }
  /** byStatus from /api/complaints/counts; missing while it loads. */
  countsByStatus?: Partial<Record<ComplaintStatus, number>>
}

const countsOf = (
  groups: readonly StatusGroup[],
  byStatus: ComplaintFileProps['countsByStatus']
) =>
  byStatus
    ? Object.fromEntries(
        groups.map(group => [
          group.id,
          group.statuses.reduce(
            (sum, status) => sum + (byStatus[status] ?? 0),
            0
          ),
        ])
      )
    : {}

/** The complaints file: one folder tab per situation, the open folder's cases below it. */
export const ComplaintFile = ({
  viewer,
  countsByStatus,
}: ComplaintFileProps) => {
  const baseId = useId()
  const groups = useMemo(() => groupsFor(viewer.role), [viewer.role])
  // Stable between renders: the tabs measure themselves again only when the numbers change.
  const counts = useMemo(
    () => countsOf(groups, countsByStatus),
    [groups, countsByStatus]
  )
  const { active, select } = useStatusTab(groups)
  const panelId = `${baseId}-panel`
  const tabId = (group: StatusGroup) => `${baseId}-tab-${group.id}`
  const isFirst = active === groups[0]

  return (
    <section
      aria-labelledby={`${baseId}-heading`}
      className='flex flex-col gap-4'
    >
      <h2
        id={`${baseId}-heading`}
        className='text-lg font-semibold text-slate-900'
      >
        {COMPLAINTS_CONTENT.heading}
      </h2>
      <div className='flex flex-col'>
        <StatusTabs
          groups={groups}
          active={active}
          onSelect={select}
          counts={counts}
          panelId={panelId}
          tabId={tabId}
        />
        <div
          role='tabpanel'
          // The cases are plain text: without this, Tab would skip the folder's content.
          tabIndex={0}
          id={panelId}
          aria-labelledby={tabId(active)}
          className={cn(
            'overflow-hidden rounded-2xl bg-white shadow-sm',
            'focus-visible:outline-purple-medium focus-visible:outline-2 focus-visible:outline-offset-2',
            // The first folder sits flush with the panel's left edge.
            isFirst && 'rounded-tl-none'
          )}
        >
          <ComplaintList
            key={active.id}
            group={active}
            viewerId={viewer.id}
            isManager={viewer.role === 'manager'}
          />
        </div>
      </div>
    </section>
  )
}
