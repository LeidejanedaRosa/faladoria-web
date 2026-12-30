import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  changeComplaintStatus,
  type StatusChange,
} from '../services/complaintsApi'
import { COMPLAINTS_QUERY_KEY } from './useComplaints'

/**
 * Moves the case on. It waits for the case and the folders to be fetched again, on any answer: a
 * 409 means someone else changed the case meanwhile, and the screen must show how it is now.
 */
export const useStatusChange = (complaintId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (change: StatusChange) =>
      changeComplaintStatus(complaintId, change),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: COMPLAINTS_QUERY_KEY }),
  })
}

export type StatusChangeMutation = ReturnType<typeof useStatusChange>
