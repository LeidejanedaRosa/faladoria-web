import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  type ComplaintDetail,
  sendComplaintMessage,
} from '../services/complaintsApi'
import { COMPLAINTS_QUERY_KEY } from './useComplaints'

export const useSendMessage = ({ id, seenUntil }: ComplaintDetail) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (text: string) =>
      sendComplaintMessage({ complaintId: id, text, seenUntil }),
    // Settled, not only on success: a closed window (409) may have sent an invitation, and the
    // screen must show the conversation as it is now.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: COMPLAINTS_QUERY_KEY }),
  })
}
