import { z } from 'zod'

import {
  MAX_INTERNAL_NOTE_LENGTH,
  MAX_PUBLIC_MESSAGE_LENGTH,
  STATUS_CHANGE_CONTENT,
} from '../data/statusChangeContent'
import { STATUS_TARGETS } from '../data/statusGroups'

const { errors } = STATUS_CHANGE_CONTENT

/** No radio starts checked: a status chosen for the person would be published unseen. */
export const statusChangeSchema = z.object({
  target: z.enum(STATUS_TARGETS, { error: errors.targetRequired }),
  publicMessage: z
    .string()
    .trim()
    .min(1, errors.publicMessageRequired)
    .max(MAX_PUBLIC_MESSAGE_LENGTH, errors.publicMessageTooLong),
  internalNote: z
    .string()
    .trim()
    .max(MAX_INTERNAL_NOTE_LENGTH, errors.internalNoteTooLong),
})

export type StatusChangeValues = z.infer<typeof statusChangeSchema>
