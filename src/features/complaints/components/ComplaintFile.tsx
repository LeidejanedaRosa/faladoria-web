import { useId, useMemo } from 'react'

import { cn } from '@shared/utils/cn'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import { groupsFor, type StatusGroup } from '../data/statusGroups'
import {
  type FilterViewer,
  useComplaintFilters,
} from '../hooks/useComplaintFilters'
import { useStatusTab } from '../hooks/useStatusTab'
import type { ComplaintStatus } from '../services/complaintsApi'
import { activeFilterCount, listFilterOf } from '../utils/complaintFilters'
import { ComplaintFilters } from './ComplaintFilters'
import { ComplaintList } from './ComplaintList'
import { StatusTabs } from './StatusTabs'

interface ComplaintFileProps {
  viewer: FilterViewer
  /** byStatus from /api/complaints/counts for the chosen place; missing while it loads. */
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
  const complaintFilters = useComplaintFilters(viewer)
  const { filters } = complaintFilters
  // The counts know the place but not the person: with one chosen, a number would contradict the
  // list below it, so the tabs show none.
  const shownCounts = filters.assignee ? undefined : countsByStatus
  // Stable between renders: the tabs measure themselves again only when the numbers change.
  const counts = useMemo(
    () => countsOf(groups, shownCounts),
    [groups, shownCounts]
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
      <ComplaintFilters
        filters={filters}
        options={complaintFilters.options}
        onStateChange={complaintFilters.setState}
        onCityChange={complaintFilters.setCity}
        onAssigneeChange={complaintFilters.setAssignee}
        onClear={complaintFilters.clear}
      />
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
          // An empty folder is only text: without this, Tab would skip what it says.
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
            filter={listFilterOf(filters)}
            isFiltered={activeFilterCount(filters) > 0}
            viewerId={viewer.id}
            isManager={viewer.role === 'manager'}
          />
        </div>
      </div>
    </section>
  )
}
