import { useRef } from 'react'

import { zodResolver } from '@hookform/resolvers/zod'
import { Button, FormAlert } from '@shared/components/ui'
import { isSameDraft } from '@shared/utils/isSameDraft'
import { useForm } from 'react-hook-form'

import { PLACES_CONTENT } from '../../data/placesContent'
import { useCreatePlace } from '../../hooks/usePlaceMutations'
import {
  type PlaceDetailsInput,
  placeDetailsSchema,
  type PlaceDetailsValues,
} from '../../schemas/placeDetailsSchema'
import type { PlaceCity } from '../../services/occurrencePlacesApi'
import {
  isDuplicateName,
  placeErrorMessage,
} from '../../utils/placeErrorMessage'
import { PlaceFields } from './PlaceFields'

const { add, errors, fields } = PLACES_CONTENT

// '' and not undefined: react-hook-form's reset leaves a native select showing its old option.
const EMPTY: PlaceDetailsInput = { name: '', type: '', neighborhood: '' }

interface AddPlaceFormProps {
  city: PlaceCity
  onAdded: (message: string) => void
}

export const AddPlaceForm = ({ city, onAdded }: AddPlaceFormProps) => {
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setError,
    formState: { errors: fieldErrors },
  } = useForm<PlaceDetailsInput, unknown, PlaceDetailsValues>({
    resolver: zodResolver(placeDetailsSchema),
    defaultValues: EMPTY,
  })
  const createMutation = useCreatePlace()
  // Its own ref: react-hook-form's setFocus does nothing right after a reset.
  const nameRef = useRef<HTMLInputElement>(null)

  const onSubmit = (details: PlaceDetailsValues) => {
    const sent = getValues()
    createMutation.mutate(
      // Only the two fields the route takes: the city given here may be a whole served-city record.
      { ...details, city: city.city, state: city.state },
      {
        onSuccess: () => {
          onAdded(add.added(details.name))
          if (!isSameDraft(sent, getValues())) return
          // Ready for the next one: a city's places are usually added a few at a time.
          reset(EMPTY)
          nameRef.current?.focus()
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
      onSubmit={event => void handleSubmit(onSubmit)(event)}
      className='flex flex-col gap-4'
    >
      {!isDuplicateName(createMutation.error) && (
        <FormAlert message={placeErrorMessage(createMutation.error)} />
      )}
      <PlaceFields
        register={register}
        errors={fieldErrors}
        nameHint={fields.nameHint}
        nameRef={nameRef}
      />
      <Button
        type='submit'
        isLoading={createMutation.isPending}
        loadingText={add.submitting}
        className='self-start'
      >
        {add.submit}
      </Button>
    </form>
  )
}
