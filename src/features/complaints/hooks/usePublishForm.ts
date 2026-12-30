import { useCategories } from '@features/complaint-categories'
import { useOccurrencePlaces } from '@features/occurrence-places'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { MODERATION_CONTENT } from '../data/moderationContent'
import { publishSchema, type PublishValues } from '../schemas/moderationSchemas'
import type { ComplaintDetail, ServedCity } from '../services/complaintsApi'
import { cityKeyOf, cityOfKey, servedCityOf } from '../utils/cityKey'
import {
  fieldOfModerationError,
  moderationErrorMessage,
} from '../utils/moderationErrorMessage'
import { useModeration } from './useModeration'

const NO_CITY: ServedCity = { city: '', state: '' }

interface PublishFormOptions {
  complaint: ComplaintDetail
  cities: readonly ServedCity[]
  onCitiesStale: () => void
  onPublished: (message: string) => void
}

/**
 * The publish form's state: the lists it chooses from, and what a refusal means. The city starts
 * as the one the person named, when it is served; the texts start empty, so nothing the person
 * wrote (a name, a phone) reaches the public board without someone rewriting it.
 */
export const usePublishForm = ({
  complaint,
  cities,
  onCitiesStale,
  onPublished,
}: PublishFormOptions) => {
  const informed = servedCityOf(cities, complaint.informedLocation)
  const form = useForm<PublishValues>({
    resolver: zodResolver(publishSchema),
    defaultValues: {
      title: '',
      description: '',
      cityKey: informed ? cityKeyOf(informed) : '',
      categoryId: '',
      occurrencePlaceId: '',
    },
  })
  const city = cityOfKey(cities, form.watch('cityKey'))
  const categories = useCategories('active')
  const places = useOccurrencePlaces(city ?? NO_CITY, 'active', Boolean(city))
  const { publish } = useModeration(complaint.id)

  // A list changed after the form loaded it: fetch it again and point at the field.
  const refetchListOf: Record<
    keyof PublishValues,
    (() => unknown) | undefined
  > = {
    cityKey: onCitiesStale,
    categoryId: () => void categories.refetch(),
    occurrencePlaceId: () => void places.refetch(),
    title: undefined,
    description: undefined,
  }

  const submit = form.handleSubmit(({ cityKey, ...values }) => {
    const chosen = cityOfKey(cities, cityKey)
    if (!chosen) return
    publish.mutate(
      { ...values, city: chosen.city, state: chosen.state },
      {
        onSuccess: () => onPublished(MODERATION_CONTENT.publish.published),
        onError: error => {
          const field = fieldOfModerationError(error)
          if (!field) return
          refetchListOf[field]?.()
          form.setError(
            field,
            { message: moderationErrorMessage(error) },
            { shouldFocus: true }
          )
        },
      }
    )
  })

  return {
    form,
    city,
    informedNotServed: complaint.informedLocation && !informed,
    categories,
    places,
    submit,
    isPublishing: publish.isPending,
    /** Shown above the form: a refusal tied to a field is shown on the field instead. */
    formError: fieldOfModerationError(publish.error)
      ? undefined
      : moderationErrorMessage(publish.error),
  }
}
