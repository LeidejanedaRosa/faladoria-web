import type { Ref } from 'react'

import { SelectField, TextField } from '@shared/components/ui'
import { mergeRefs } from '@shared/utils/mergeRefs'
import type { FieldErrors, UseFormRegister } from 'react-hook-form'

import { PLACE_TYPE_LABELS, PLACES_CONTENT } from '../../data/placesContent'
import type { PlaceDetailsInput } from '../../schemas/placeDetailsSchema'
import { PLACE_TYPES } from '../../services/occurrencePlacesApi'

const { fields } = PLACES_CONTENT

interface PlaceFieldsProps {
  register: UseFormRegister<PlaceDetailsInput>
  errors: FieldErrors<PlaceDetailsInput>
  nameHint: string
  /** For a form that moves focus to the name itself (react-hook-form's setFocus can't after a reset). */
  nameRef?: Ref<HTMLInputElement>
}

/** Name, type and neighborhood: the same fields to add a place and to fix one. */
export const PlaceFields = ({
  register,
  errors,
  nameHint,
  nameRef,
}: PlaceFieldsProps) => {
  const { ref: nameRegisterRef, ...nameField } = register('name')

  return (
    <div className='grid max-w-2xl gap-4 sm:grid-cols-2'>
      <TextField
        label={fields.name}
        hint={nameHint}
        error={errors.name?.message}
        autoComplete='off'
        className='sm:col-span-2'
        ref={mergeRefs(nameRegisterRef, nameRef)}
        {...nameField}
      />
      <SelectField
        label={fields.type}
        error={errors.type?.message}
        {...register('type')}
      >
        <option value=''>{fields.typePlaceholder}</option>
        {PLACE_TYPES.map(type => (
          <option key={type} value={type}>
            {PLACE_TYPE_LABELS[type]}
          </option>
        ))}
      </SelectField>
      <TextField
        label={fields.neighborhood}
        error={errors.neighborhood?.message}
        autoComplete='off'
        {...register('neighborhood')}
      />
    </div>
  )
}
