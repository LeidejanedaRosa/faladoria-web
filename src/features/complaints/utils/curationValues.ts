import type { PublishValues } from '../schemas/moderationSchemas'
import type { ComplaintDetail } from '../services/complaintsApi'
import { cityKeyOf } from './cityKey'

type Curated = NonNullable<ComplaintDetail['curatedData']>

/** The form's values for a curation already published: the correction starts from them. */
export const curationValuesOf = (curated: Curated): PublishValues => ({
  title: curated.title,
  description: curated.description,
  cityKey: cityKeyOf(curated),
  categoryId: curated.categoryId ?? '',
  occurrencePlaceId: curated.occurrencePlaceId ?? '',
})

export const isSameCuration = (a: PublishValues, b: PublishValues) =>
  (Object.keys(a) as (keyof PublishValues)[]).every(key => a[key] === b[key])
