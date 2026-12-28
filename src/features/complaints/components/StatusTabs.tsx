import { type KeyboardEvent, type RefObject, useEffect, useRef } from 'react'

import { cn } from '@shared/utils/cn'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import type { StatusGroup } from '../data/statusGroups'

/** The tab a key leads to (arrows wrap around), or undefined for any other key. */
const targetTab = (key: string, active: number, last: number) => {
  switch (key) {
    case 'ArrowRight':
      return active === last ? 0 : active + 1
    case 'ArrowLeft':
      return active === 0 ? last : active - 1
    case 'Home':
      return 0
    case 'End':
      return last
    default:
      return undefined
  }
}

/**
 * On a phone the bar scrolls: a folder opened from the address may start out of sight.
 * scrollIntoView would also scroll the page, so only the bar moves. The counts arrive later and
 * widen the tabs, so they measure again.
 */
const useActiveTabInView = (
  listRef: RefObject<HTMLDivElement | null>,
  tabRefs: RefObject<(HTMLButtonElement | null)[]>,
  activeIndex: number,
  counts: unknown
) =>
  useEffect(() => {
    const list = listRef.current
    const tab = tabRefs.current[activeIndex]
    if (!list || !tab) return
    const right = tab.offsetLeft + tab.offsetWidth
    if (tab.offsetLeft < list.scrollLeft) list.scrollLeft = tab.offsetLeft
    else if (right > list.scrollLeft + list.clientWidth)
      list.scrollLeft = right - list.clientWidth
  }, [listRef, tabRefs, activeIndex, counts])

/** The folder's ear: rounded on the left, its right edge cut on a slant. */
const FolderEar = ({ isActive }: { isActive: boolean }) => (
  <span
    aria-hidden='true'
    className={cn(
      'absolute inset-0 rounded-tl-lg rounded-tr-md [clip-path:polygon(0_0,calc(100%-16px)_0,100%_100%,0_100%)]',
      isActive ? 'bg-white' : 'bg-lavender/45'
    )}
  />
)

interface StatusTabsProps {
  groups: readonly StatusGroup[]
  active: StatusGroup
  onSelect: (group: StatusGroup) => void
  /** Cases per folder; missing while the counts load, or when they fail. */
  counts: Partial<Record<StatusGroup['id'], number>>
  /** Ties each tab to the panel below it. */
  panelId: string
  tabId: (group: StatusGroup) => string
}

/**
 * Folder-shaped tabs over the list (WAI-ARIA tabs pattern): one tab in the Tab order, arrows and
 * Home/End move between folders and open them at once. The open folder is white and joins the
 * panel; the others sit behind it.
 */
export const StatusTabs = ({
  groups,
  active,
  onSelect,
  counts,
  panelId,
  tabId,
}: StatusTabsProps) => {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const listRef = useRef<HTMLDivElement>(null)
  const activeIndex = groups.indexOf(active)

  useActiveTabInView(listRef, tabRefs, activeIndex, counts)

  const onKeyDown = (event: KeyboardEvent) => {
    const target = targetTab(event.key, activeIndex, groups.length - 1)
    if (target === undefined) return
    event.preventDefault()
    onSelect(groups[target])
    tabRefs.current[target]?.focus()
  }

  return (
    <div
      ref={listRef}
      role='tablist'
      aria-label={COMPLAINTS_CONTENT.tabsLabel}
      className='relative flex scrollbar-none overflow-x-auto'
    >
      {groups.map((group, index) => {
        const isActive = group === active
        const count = counts[group.id]
        return (
          <button
            key={group.id}
            ref={element => {
              tabRefs.current[index] = element
            }}
            type='button'
            role='tab'
            id={tabId(group)}
            aria-selected={isActive}
            aria-controls={panelId}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onSelect(group)}
            onKeyDown={onKeyDown}
            className={cn(
              'relative -mr-3 flex min-h-12 shrink-0 items-center gap-2 pr-8 pl-4 text-base whitespace-nowrap lg:min-h-10 lg:text-sm',
              isActive
                ? 'text-purple-dark z-10 font-semibold'
                : 'font-medium text-slate-700 hover:text-slate-900'
            )}
          >
            <FolderEar isActive={isActive} />
            <span className='relative'>{group.label}</span>
            {/* The number stays in the name ("Em aberto 2 casos"): voice control users say
                what they see (WCAG 2.5.3). The spaces are real so the name doesn't
                hinge on the flex layout (an inline span would glue "aberto2casos"). */}
            {count !== undefined && (
              <>
                {' '}
                <span
                  className={cn(
                    'relative text-sm font-semibold tabular-nums',
                    isActive ? 'text-purple-dark' : 'text-slate-600'
                  )}
                >
                  {count}{' '}
                  <span className='sr-only'>
                    {COMPLAINTS_CONTENT.casesUnit(count)}
                  </span>
                </span>
              </>
            )}
          </button>
        )
      })}
    </div>
  )
}
