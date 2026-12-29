import { useMutation } from '@tanstack/react-query'

import { openAttachment } from '../services/complaintsApi'

/** Asked on each click, never cached: the link lasts 5 minutes and each request is logged. */
export const useOpenAttachment = (complaintId: string, attachmentId: string) =>
  useMutation({ mutationFn: () => openAttachment(complaintId, attachmentId) })
