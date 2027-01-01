import { useEffect } from 'react'

import { useCategories } from '@features/complaint-categories'
import { useOccurrencePlaces } from '@features/occurrence-places'
import { zodResolver } from '@hookform/resolvers/zod'
import type { UseMutationResult } from '@tanstack/react-query'
import {
  useForm,
  type UseFormReturn,
  type UseFormSetError,
} from 'react-hook-form'

import { MODERATION_CONTENT } from '../data/moderationContent'
import { publishSchema, type PublishValues } from '../schemas/moderationSchemas'
import type {
  ComplaintDetail,
  CuratedData,
  ServedCity,
} from '../services/complaintsApi'
import { cityKeyOf, cityOfKey, servedCityOf } from '../utils/cityKey'
import { isSameCuration } from '../utils/curationValues'
import {
  fieldOfModerationError,
  moderationErrorMessage,
} from '../utils/moderationErrorMessage'
import { vanishedChoices } from '../utils/vanishedChoices'

const NO_CITY: ServedCity = { city: '', state: '' }

const { errors } = MODERATION_CONTENT
const CHOOSE_AGAIN = {
  cityKey: errors.cityRequired,
  categoryId: errors.categoryRequired,
  occurrencePlaceId: errors.placeRequired,
} as const

/** Each vanished choice asks to be made again; the first one gets the focus. */
const chooseAgain = (
  setError: UseFormSetError<PublishValues>,
  fields: readonly (keyof typeof CHOOSE_AGAIN)[]
) =>
  fields.forEach((field, index) =>
    setError(
      field,
      { message: CHOOSE_AGAIN[field] },
      { shouldFocus: index === 0 }
    )
  )

/**
 * A select shows no value its options do not have yet, and does not take it back when they come.
 * Once the list arrives, the value goes back in; gone from the list, it goes away, so what the
 * screen shows is what would be sent. Leaving the select while it loads stores its empty value:
 * an empty field falls back to the one the form started with.
 */
const useChoiceInList = (
  form: UseFormReturn<PublishValues>,
  field: 'categoryId' | 'occurrencePlaceId',
  items: readonly { id: string }[] | undefined
) =>
  useEffect(() => {
    if (!items) return
    const value =
      form.getValues(field) || (form.formState.defaultValues?.[field] ?? '')
    form.setValue(field, items.some(item => item.id === value) ? value : '')
  }, [form, field, items])

/** Shown above the form: a refusal tied to a field is shown on the field instead. */
const formErrorOf = (error: unknown) =>
  fieldOfModerationError(error) ? undefined : moderationErrorMessage(error)

/** What publishing starts from: only the city the person named, when it is served. */
const blankValues = (informed: ServedCity | undefined): PublishValues => ({
  title: '',
  description: '',
  cityKey: informed ? cityKeyOf(informed) : '',
  categoryId: '',
  occurrencePlaceId: '',
})

interface CurationFormOptions {
  complaint: ComplaintDetail
  cities: readonly ServedCity[]
  onCitiesStale: () => void
  save: UseMutationResult<void, Error, CuratedData>
  /** A correction starts from the curation already published; nothing sent when it is kept. */
  initial?: PublishValues
  onUnchanged?: () => void
}

/**
 * The curation form's state: the lists it chooses from, and what a refusal means. To publish, the
 * city starts as the one the person named, when it is served, and the texts start empty, so
 * nothing the person wrote (a name, a phone) reaches the public board without someone rewriting
 * it. To correct, everything starts as published.
 */
export const useCurationForm = ({
  complaint,
  cities,
  onCitiesStale,
  save,
  initial,
  onUnchanged,
}: CurationFormOptions) => {
  const informed = servedCityOf(cities, complaint.informedLocation)
  const form = useForm<PublishValues>({
    resolver: zodResolver(publishSchema),
    defaultValues: initial ?? blankValues(informed),
  })
  const city = cityOfKey(cities, form.watch('cityKey'))
  const categories = useCategories('active')
  const places = useOccurrencePlaces(city ?? NO_CITY, 'active', Boolean(city))
  useChoiceInList(form, 'categoryId', categories.data)
  useChoiceInList(form, 'occurrencePlaceId', places.data)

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
    if (initial && isSameCuration({ cityKey, ...values }, initial)) {
      onUnchanged?.()
      return
    }
    const vanished = vanishedChoices(
      { cityKey, ...values },
      {
        cities,
        categoryIds: categories.data?.map(category => category.id),
        placeIds: places.data?.map(place => place.id),
      }
    )
    if (vanished.length > 0) {
      chooseAgain(form.setError, vanished)
      return
    }
    // Found by vanishedChoices above; the check only tells TypeScript.
    const chosen = cityOfKey(cities, cityKey)
    if (!chosen) return
    save.mutate(
      { ...values, city: chosen.city, state: chosen.state },
      {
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
    informedNotServed: !initial && complaint.informedLocation && !informed,
    categories,
    places,
    submit,
    isSaving: save.isPending,
    formError: formErrorOf(save.error),
  }
}
