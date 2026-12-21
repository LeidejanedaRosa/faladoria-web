import { isApiError } from '@shared/lib/api'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'

const { conversation: content } = COMPLAINTS_CONTENT

/** What a failed send means to the person writing. */
export const sendErrorMessage = (error: unknown) => {
  if (!isApiError(error)) return content.sendFailed
  switch (error.code) {
    // The API's own text says what happened to the invitation (sent now, already pending, or
    // not set up): only it knows.
    case 'CITIZEN_WINDOW_CLOSED':
      return `${content.notSent} ${error.message}`
    case 'MESSAGE_DELIVERY_FAILED':
      return content.deliveryFailed
    case 'MESSAGING_UNAVAILABLE':
      return content.messagingUnavailable
    default:
      return content.sendFailed
  }
}
