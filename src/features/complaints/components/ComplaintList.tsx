import { Button, LoadError } from '@shared/components/ui'
import { useLoadMoreFocus } from '@shared/hooks/useLoadMoreFocus'
import { useRecoveryFocus } from '@shared/hooks/useRecoveryFocus'
import { cn } from '@shared/utils/cn'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import type { StatusGroup } from '../data/statusGroups'
import { useComplaints } from '../hooks/useComplaints'
import { COMPLAINT_COLUMNS } from './complaintColumns'
import { ComplaintItem } from './ComplaintItem'

const { columns, ...content } = COMPLAINTS_CONTENT

const ListSkeleton = () => (
  <output className='flex flex-col gap-4 p-5'>
    <span className='sr-only'>{content.loading}</span>
    {[0, 1, 2].map(item => (
      <span
        key={item}
        aria-hidden='true'
        className='h-12 w-full animate-pulse rounded-lg bg-slate-100 motion-reduce:animate-none'
      />
    ))}
  </output>
)

/** Desktop only, and only for the eye: each value already carries its label. */
const ListHeader = ({ isManager }: { isManager: boolean }) => (
  <div
    aria-hidden='true'
    className={cn(
      'hidden bg-slate-50 px-5 py-2.5 text-sm font-semibold text-slate-600',
      COMPLAINT_COLUMNS
    )}
  >
    <span>{columns.complaint}</span>
    <span>{columns.city}</span>
    <span>{isManager ? columns.sentBy : columns.assignee}</span>
    <span>{columns.receivedAt}</span>
  </div>
)

interface LoadMoreProps {
  hasFailed: boolean
  isLoading: boolean
  onLoadMore: () => void
}

/** The same button loads and retries, so it never leaves and keeps the focus when a page fails. */
const LoadMore = ({ hasFailed, isLoading, onLoadMore }: LoadMoreProps) => (
  <div className='flex flex-col items-start gap-3 border-t border-slate-100 p-4 sm:px-5'>
    {hasFailed && !isLoading && (
      <p role='alert' className='text-base text-red-800'>
        {content.loadMoreError}
      </p>
    )}
    <Button
      variant='secondary'
      isLoading={isLoading}
      loadingText={content.loadingMore}
      onClick={onLoadMore}
    >
      {content.loadMore}
    </Button>
  </div>
)

interface ComplaintListProps {
  group: StatusGroup
  viewerId: string
  isManager: boolean
}

/** The cases of one folder, newest first; older pages on request. */
export const ComplaintList = ({
  group,
  viewerId,
  isManager,
}: ComplaintListProps) => {
  const query = useComplaints(group.statuses)
  const { targetRef, isRetrying, retry } = useRecoveryFocus<HTMLDivElement>(
    query.refetch
  )
  const { isFetchingNextPage, hasNextPage } = query
  const complaints = query.data?.pages.flatMap(page => page.complaints) ?? []
  const { listRef, onLoadMore } = useLoadMoreFocus<HTMLUListElement>({
    count: complaints.length,
    isFetchingNextPage,
    hasNextPage,
  })

  // A failed next page keeps the cases already on screen: LoadMore says it, next to the button.
  if (isRetrying || (query.isError && !query.isFetchNextPageError)) {
    return (
      <div className='p-5'>
        <LoadError
          message={content.loadError}
          isRetrying={isRetrying}
          onRetry={() => void retry()}
        />
      </div>
    )
  }
  if (query.isPending) return <ListSkeleton />

  const loadMore = () => {
    onLoadMore(complaints.length)
    void query.fetchNextPage()
  }

  return (
    <div ref={targetRef} tabIndex={-1} className='focus:outline-none'>
      {complaints.length === 0 ? (
        <p className='p-8 text-center text-base text-slate-600'>
          {content.empty}
        </p>
      ) : (
        <>
          <ListHeader isManager={isManager} />
          <ul ref={listRef} tabIndex={-1} className='focus:outline-none'>
            {complaints.map(complaint => (
              <ComplaintItem
                key={complaint.id}
                complaint={complaint}
                viewerId={viewerId}
                isManager={isManager}
                showStatus={group.statuses.length > 1}
              />
            ))}
          </ul>
          {hasNextPage && (
            <LoadMore
              hasFailed={query.isFetchNextPageError}
              isLoading={isFetchingNextPage}
              onLoadMore={loadMore}
            />
          )}
        </>
      )}
    </div>
  )
}
