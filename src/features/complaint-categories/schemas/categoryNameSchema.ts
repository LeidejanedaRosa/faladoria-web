import { z } from 'zod'

import {
  CATEGORIES_CONTENT,
  MAX_CATEGORY_NAME_LENGTH,
} from '../data/categoriesContent'

const { errors } = CATEGORIES_CONTENT

/** The API's own rule (trimmed, 1 to 100 characters), checked before the request. */
export const categoryNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, errors.nameRequired)
    .max(MAX_CATEGORY_NAME_LENGTH, errors.nameTooLong),
})

export type CategoryNameValues = z.infer<typeof categoryNameSchema>
