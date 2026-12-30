import { useMutation, useQueryClient } from '@tanstack/react-query'

import { claimComplaint, reassignComplaint } from '../services/complaintsApi'
import { COMPLAINTS_QUERY_KEY } from './useComplaints'

/**
 * Take a case, or (admin) pass it on. Both fetch the case and the folders again on any answer:
 * "Comigo" and "Sem responsável" count it, and a 409 means someone else took it meanwhile.
 */
export const useAssignment = (complaintId: string) => {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: COMPLAINTS_QUERY_KEY })

  const claim = useMutation({
    mutationFn: () => claimComplaint(complaintId),
    onSettled: refresh,
  })
  const reassign = useMutation({
    mutationFn: (assigneeId: string) =>
      reassignComplaint(complaintId, assigneeId),
    // A failed claim must not outlive the next action: its alert would stay, and its focus rule
    // would pull the focus away from this form.
    onMutate: () => claim.reset(),
    onSettled: refresh,
  })
  return { claim, reassign }
}

export type Assignment = ReturnType<typeof useAssignment>
