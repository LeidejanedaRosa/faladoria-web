import { useQuery } from '@tanstack/react-query'

import {
  type CountsFilter,
  fetchComplaintCounts,
} from '../services/complaintCounts'

const COMPLAINT_COUNTS_QUERY_KEY = ['complaints', 'counts'] as const

/** Without a filter: the inbox numbers. With one: the folder numbers of the filtered file. */
export const useComplaintCounts = (filter: CountsFilter = {}) =>
  useQuery({
    queryKey: [...COMPLAINT_COUNTS_QUERY_KEY, filter],
    queryFn: ({ signal }) => fetchComplaintCounts(filter, signal),
  })
