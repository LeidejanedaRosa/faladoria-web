import { z } from 'zod'

import {
  MAX_NEIGHBORHOOD_LENGTH,
  MAX_PLACE_NAME_LENGTH,
  PLACES_CONTENT,
} from '../data/placesContent'
import { PLACE_TYPES } from '../services/occurrencePlacesApi'

const { errors } = PLACES_CONTENT

/** The API's own rules, checked before the request. The type starts as '' (no default: it would
 * be saved without anyone choosing it), so the form holds text and the output is a valid type. */
export const placeDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, errors.nameRequired)
    .max(MAX_PLACE_NAME_LENGTH, errors.nameTooLong),
  type: z.string().pipe(z.enum(PLACE_TYPES, { error: errors.typeRequired })),
  neighborhood: z
    .string()
    .trim()
    .max(MAX_NEIGHBORHOOD_LENGTH, errors.neighborhoodTooLong),
})

export type PlaceDetailsInput = z.input<typeof placeDetailsSchema>
export type PlaceDetailsValues = z.output<typeof placeDetailsSchema>
