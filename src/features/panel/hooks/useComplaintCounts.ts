import { useQuery } from '@tanstack/react-query'

import {
  type CountsPlace,
  fetchComplaintCounts,
} from '../services/complaintCounts'

const COMPLAINT_COUNTS_QUERY_KEY = ['complaints', 'counts'] as const

/** Without a place: the inbox numbers. With one: the folder numbers of the filtered file. */
export const useComplaintCounts = (place: CountsPlace = {}) =>
  useQuery({
    queryKey: [...COMPLAINT_COUNTS_QUERY_KEY, place],
    queryFn: ({ signal }) => fetchComplaintCounts(place, signal),
  })
