import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  approveComplaint,
  type CuratedData,
  rejectComplaint,
} from '../services/complaintsApi'
import { COMPLAINTS_QUERY_KEY } from './useComplaints'

/**
 * Publish and reject. Both wait for the case and the folders to be fetched again, so the screen
 * never shows the case as still open once it is done; a failure fetches them too, as a 409 means
 * someone else changed the case meanwhile.
 */
export const useModeration = (complaintId: string) => {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: COMPLAINTS_QUERY_KEY })

  const publish = useMutation({
    mutationFn: (curatedData: CuratedData) =>
      approveComplaint(complaintId, curatedData),
    onSettled: refresh,
  })
  const reject = useMutation({
    mutationFn: (reason: string) => rejectComplaint(complaintId, reason),
    onSettled: refresh,
  })
  return { publish, reject }
}

export type Moderation = ReturnType<typeof useModeration>
