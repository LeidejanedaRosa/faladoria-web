import { cn } from '@shared/utils/cn'
import { type ListStatus, searchWithStatus } from '@shared/utils/listStatus'
import { Link, useSearchParams } from 'react-router-dom'

interface StatusFilterProps {
  /** Names the navigation, e.g. "Situação das cidades". */
  label: string
  labels: Record<ListStatus, string>
  current: ListStatus
  counts: Partial<Record<ListStatus, number>>
}

/**
 * Links, not tabs: each list has its own address, so the back button and a shared link work.
 * aria-current says which one is showing.
 */
export const StatusFilter = ({
  label,
  labels,
  current,
  counts,
}: StatusFilterProps) => {
  const [searchParams] = useSearchParams()
  return (
    <nav aria-label={label}>
      <ul className='inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1'>
        {(['active', 'removed'] as const).map(status => {
          const isCurrent = status === current
          const count = counts[status]
          return (
            <li key={status}>
              <Link
                to={{ search: searchWithStatus(searchParams, status) }}
                replace
                aria-current={isCurrent ? 'true' : undefined}
                className={cn(
                  'flex min-h-12 items-center rounded-md px-4 text-base font-medium transition-colors motion-reduce:transition-none',
                  isCurrent
                    ? 'text-purple-dark bg-white shadow-sm'
                    : 'text-slate-700 hover:text-slate-900'
                )}
              >
                {labels[status]}
                {count !== undefined && (
                  <>
                    {' '}
                    <span className='ml-2 text-sm text-slate-600'>
                      ({count})
                    </span>
                  </>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
