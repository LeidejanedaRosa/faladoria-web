import { useMutation, useQueryClient } from '@tanstack/react-query'

import { type ComplaintDetail, sendInvite } from '../services/complaintsApi'
import { COMPLAINTS_QUERY_KEY } from './useComplaints'

export const useSendInvite = ({ id, seenUntil }: ComplaintDetail) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => sendInvite(id, seenUntil),
    // Settled, not only on success: a 409 means the screen was out of date (the window is open
    // again, or an invitation is already out), and the reload shows how things are now.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: COMPLAINTS_QUERY_KEY }),
  })
}
