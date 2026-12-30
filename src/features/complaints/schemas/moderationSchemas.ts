import { z } from 'zod'

import {
  MAX_DESCRIPTION_LENGTH,
  MAX_REASON_LENGTH,
  MAX_TITLE_LENGTH,
  MODERATION_CONTENT,
} from '../data/moderationContent'

const { errors } = MODERATION_CONTENT

/** The selects start as '': a choice made for the person would be published unseen. */
const chosen = (message: string) => z.string().min(1, message)

export const publishSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, errors.titleRequired)
    .max(MAX_TITLE_LENGTH, errors.titleTooLong),
  description: z
    .string()
    .trim()
    .min(1, errors.descriptionRequired)
    .max(MAX_DESCRIPTION_LENGTH, errors.descriptionTooLong),
  /** The served city's `state/city` key: the select holds one value for the pair. */
  cityKey: chosen(errors.cityRequired),
  categoryId: chosen(errors.categoryRequired),
  occurrencePlaceId: chosen(errors.placeRequired),
})

export type PublishValues = z.infer<typeof publishSchema>

export const rejectSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, errors.reasonRequired)
    .max(MAX_REASON_LENGTH, errors.reasonTooLong),
})

export type RejectValues = z.infer<typeof rejectSchema>
