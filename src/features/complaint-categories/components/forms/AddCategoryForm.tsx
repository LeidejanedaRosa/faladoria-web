import { useRef } from 'react'

import { zodResolver } from '@hookform/resolvers/zod'
import { Button, FormAlert, TextField } from '@shared/components/ui'
import { isSameDraft } from '@shared/utils/isSameDraft'
import { mergeRefs } from '@shared/utils/mergeRefs'
import { useForm } from 'react-hook-form'

import { CATEGORIES_CONTENT } from '../../data/categoriesContent'
import { useCreateCategory } from '../../hooks/useCategoryMutations'
import {
  categoryNameSchema,
  type CategoryNameValues,
} from '../../schemas/categoryNameSchema'
import {
  categoryErrorMessage,
  isDuplicateName,
} from '../../utils/categoryErrorMessage'

const { add, errors } = CATEGORIES_CONTENT

interface AddCategoryFormProps {
  onAdded: (message: string) => void
}

export const AddCategoryForm = ({ onAdded }: AddCategoryFormProps) => {
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setError,
    formState: { errors: fieldErrors },
  } = useForm<CategoryNameValues>({
    resolver: zodResolver(categoryNameSchema),
    defaultValues: { name: '' },
  })
  const createMutation = useCreateCategory()
  // Its own ref: react-hook-form's setFocus does nothing right after a reset.
  const nameRef = useRef<HTMLInputElement>(null)
  const { ref: registerRef, ...nameField } = register('name')

  const onSubmit = ({ name }: CategoryNameValues) => {
    const sent = getValues()
    createMutation.mutate(name, {
      onSuccess: () => {
        onAdded(add.added(name))
        if (!isSameDraft(sent, getValues())) return
        // Ready for the next one: classifications are usually added a few at a time.
        reset({ name: '' })
        nameRef.current?.focus()
      },
      onError: error => {
        if (isDuplicateName(error)) {
          setError(
            'name',
            { message: errors.COMPLAINT_CATEGORY_ALREADY_EXISTS },
            { shouldFocus: true }
          )
        }
      },
    })
  }

  return (
    <form
      noValidate
      onSubmit={event => void handleSubmit(onSubmit)(event)}
      className='flex flex-col gap-4'
    >
      {!isDuplicateName(createMutation.error) && (
        <FormAlert message={categoryErrorMessage(createMutation.error)} />
      )}
      <TextField
        label={add.label}
        hint={add.hint}
        error={fieldErrors.name?.message}
        autoComplete='off'
        className='max-w-xl'
        ref={mergeRefs(registerRef, nameRef)}
        {...nameField}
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
