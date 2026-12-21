import { useEffect } from 'react'

import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  type ComplaintDetail,
  markComplaintRead,
} from '../services/complaintsApi'
import { COMPLAINTS_QUERY_KEY } from './useComplaints'

/**
 * Marks the case as read once its news is on screen. Opening the drawer is not enough for the
 * team: a new message is only seen in the Conversa tab. A failure is left alone: the case just
 * stays bold, and the next look tries again.
 */
export const useMarkAsRead = (
  { id, isUnread, seenUntil }: ComplaintDetail,
  isSeen: boolean
) => {
  const queryClient = useQueryClient()
  const { mutate } = useMutation({
    mutationFn: () => markComplaintRead(id, seenUntil),
    // The bold in the list, the counts and the badge all come from the API.
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: COMPLAINTS_QUERY_KEY }),
  })

  useEffect(() => {
    if (isSeen && isUnread) mutate()
  }, [isSeen, isUnread, seenUntil, mutate])
}
