import { useInfiniteQuery } from '@tanstack/react-query'

import {
  type ComplaintListFilter,
  type ComplaintStatus,
  fetchComplaints,
} from '../services/complaintsApi'

/** Every complaints query (lists, detail, counts) starts with it. */
export const COMPLAINTS_QUERY_KEY = ['complaints'] as const

/** One folder's cases, newest first, one page per cursor (the API sets the page size). */
export const useComplaints = (
  statuses: readonly ComplaintStatus[],
  filter: ComplaintListFilter = {}
) =>
  useInfiniteQuery({
    queryKey: [...COMPLAINTS_QUERY_KEY, 'list', ...statuses, filter],
    queryFn: ({ pageParam, signal }) =>
      fetchComplaints(statuses, filter, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: lastPage => lastPage.nextCursor,
  })
