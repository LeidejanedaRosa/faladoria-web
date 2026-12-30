import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  addInternalNote,
  revokeIdentitySharing,
  shareIdentity,
} from '../services/complaintsApi'
import { COMPLAINTS_QUERY_KEY } from './useComplaints'

/** Waits for the case to be fetched again on any answer: the note, or the name's new state, is
 * then on screen, and a 409 shows what someone else changed. */
const useCaseMutation = <T>(action: (value: T) => Promise<void>) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: action,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: COMPLAINTS_QUERY_KEY }),
  })
}

export const useAddNote = (complaintId: string) =>
  useCaseMutation((text: string) => addInternalNote(complaintId, text))

export const useIdentitySharing = (complaintId: string) => ({
  share: useCaseMutation(() => shareIdentity(complaintId)),
  revoke: useCaseMutation(() => revokeIdentitySharing(complaintId)),
})
