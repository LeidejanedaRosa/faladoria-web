import { isApiError } from '@shared/lib/api'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'

const { conversation: content } = COMPLAINTS_CONTENT

/** What a failed invitation means to the person who asked for it (docs/API.md, 7.8). */
export const inviteErrorMessage = (error: unknown) => {
  if (!isApiError(error)) return content.inviteFailed
  switch (error.code) {
    case 'INVITE_NOT_NEEDED':
      return content.inviteNotNeeded
    case 'ALREADY_INVITED':
      return content.alreadyInvited
    case 'MESSAGE_DELIVERY_FAILED':
      return content.inviteDeliveryFailed
    case 'MESSAGING_UNAVAILABLE':
    case 'INVITE_UNAVAILABLE':
      return content.inviteUnavailable
    default:
      return content.inviteFailed
  }
}
