import { useMutation, useQueryClient } from '@tanstack/react-query'

import { type CuratedData, updateCuratedData } from '../services/complaintsApi'
import { COMPLAINTS_QUERY_KEY } from './useComplaints'

/** Corrects the curation, then waits for the case to be fetched again, so the summary shows the
 * corrected text as soon as the form closes. */
export const useCorrection = (complaintId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (curatedData: CuratedData) =>
      updateCuratedData(complaintId, curatedData),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: COMPLAINTS_QUERY_KEY }),
  })
}
