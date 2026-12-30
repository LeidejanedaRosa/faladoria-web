import { useEffect, useId } from 'react'

import { zodResolver } from '@hookform/resolvers/zod'
import { FormAlert, SaveCancelActions } from '@shared/components/ui'
import { isSameDraft } from '@shared/utils/isSameDraft'
import { useForm } from 'react-hook-form'

import { PLACES_CONTENT } from '../../data/placesContent'
import { useUpdatePlace } from '../../hooks/usePlaceMutations'
import {
  type PlaceDetailsInput,
  placeDetailsSchema,
  type PlaceDetailsValues,
} from '../../schemas/placeDetailsSchema'
import type { OccurrencePlace } from '../../services/occurrencePlacesApi'
import {
  isDuplicateName,
  placeErrorMessage,
} from '../../utils/placeErrorMessage'
import { PlaceFields } from './PlaceFields'

const { row, errors } = PLACES_CONTENT

interface EditPlaceFormProps {
  place: OccurrencePlace
  /** Called with the announcement after saving, or with nothing when cancelled. */
  onDone: (message?: string) => void
  /** Called instead when the fields changed while saving: the form stays open with the new values. */
  onSaved: (message: string) => void
}

export const EditPlaceForm = ({
  place,
  onDone,
  onSaved,
}: EditPlaceFormProps) => {
  const {
    register,
    handleSubmit,
    getValues,
    setError,
    setFocus,
    formState: { errors: fieldErrors },
  } = useForm<PlaceDetailsInput, unknown, PlaceDetailsValues>({
    resolver: zodResolver(placeDetailsSchema),
    defaultValues: {
      name: place.name,
      type: place.type,
      neighborhood: place.neighborhood ?? '',
    },
  })
  const updateMutation = useUpdatePlace()
  const captionId = useId()

  useEffect(() => setFocus('name'), [setFocus])

  const onSubmit = (details: PlaceDetailsValues) => {
    const sent = getValues()
    updateMutation.mutate(
      { occurrencePlaceId: place.id, ...details },
      {
        onSuccess: () => {
          const message = row.saved(details.name)
          if (isSameDraft(sent, getValues())) onDone(message)
          else onSaved(message)
        },
        onError: error => {
          if (isDuplicateName(error)) {
            setError(
              'name',
              { message: errors.OCCURRENCE_PLACE_ALREADY_EXISTS },
              { shouldFocus: true }
            )
          }
        },
      }
    )
  }

  return (
    <form
      noValidate
      aria-labelledby={captionId}
      onSubmit={event => void handleSubmit(onSubmit)(event)}
      className='flex flex-col gap-4'
    >
      <div className='flex flex-col gap-1'>
        <p id={captionId} className='text-base font-semibold text-slate-900'>
          {row.editing(place.name)}
        </p>
        <p className='text-sm text-slate-600'>{row.cityFixed}</p>
      </div>
      {!isDuplicateName(updateMutation.error) && (
        <FormAlert message={placeErrorMessage(updateMutation.error)} />
      )}
      <PlaceFields
        register={register}
        errors={fieldErrors}
        nameHint={row.hint}
      />
      <SaveCancelActions
        isSaving={updateMutation.isPending}
        onCancel={() => onDone()}
        labels={row}
      />
    </form>
  )
}
