import { isApiError } from '@shared/lib/api'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'

const { attachment: content } = COMPLAINTS_CONTENT

/**
 * The link goes straight into `src` and `href`: only an https address may, so a `javascript:` or
 * `data:` one from a broken or tampered answer never runs in the panel.
 */
export const isSafeLink = (url: string) => {
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

/** What a failed opening means to the person who clicked (docs/API.md, 7.9). */
export const attachmentErrorMessage = (error: unknown) => {
  if (!isApiError(error)) return content.failed
  switch (error.code) {
    case 'ATTACHMENTS_UNAVAILABLE':
      return content.unavailable
    case 'ATTACHMENT_NOT_FOUND':
      return content.notFound
    default:
      return content.failed
  }
}
