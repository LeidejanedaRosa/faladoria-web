import { useEffect, useId } from 'react'

import { zodResolver } from '@hookform/resolvers/zod'
import { FormAlert, SaveCancelActions, TextField } from '@shared/components/ui'
import { isSameDraft } from '@shared/utils/isSameDraft'
import { useForm } from 'react-hook-form'

import { CATEGORIES_CONTENT } from '../../data/categoriesContent'
import { useRenameCategory } from '../../hooks/useCategoryMutations'
import {
  categoryNameSchema,
  type CategoryNameValues,
} from '../../schemas/categoryNameSchema'
import type { Category } from '../../services/categoriesApi'
import {
  categoryErrorMessage,
  isDuplicateName,
} from '../../utils/categoryErrorMessage'

const { row, errors } = CATEGORIES_CONTENT

interface RenameCategoryFormProps {
  category: Category
  /** Called with the announcement after saving, or with nothing when cancelled. */
  onDone: (message?: string) => void
  /** Called instead when the fields changed while saving: the form stays open with the new values. */
  onSaved: (message: string) => void
}

export const RenameCategoryForm = ({
  category,
  onDone,
  onSaved,
}: RenameCategoryFormProps) => {
  const {
    register,
    handleSubmit,
    getValues,
    setError,
    setFocus,
    formState: { errors: fieldErrors },
  } = useForm<CategoryNameValues>({
    resolver: zodResolver(categoryNameSchema),
    defaultValues: { name: category.name },
  })
  const renameMutation = useRenameCategory()
  const captionId = useId()

  useEffect(() => setFocus('name'), [setFocus])

  const onSubmit = ({ name }: CategoryNameValues) => {
    const sent = getValues()
    renameMutation.mutate(
      { categoryId: category.id, name },
      {
        onSuccess: () => {
          const message = row.renamed(category.name, name)
          if (isSameDraft(sent, getValues())) onDone(message)
          else onSaved(message)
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
      <p id={captionId} className='text-base font-semibold text-slate-900'>
        {row.editing(category.name)}
      </p>
      {!isDuplicateName(renameMutation.error) && (
        <FormAlert message={categoryErrorMessage(renameMutation.error)} />
      )}
      <TextField
        label={row.label}
        hint={row.hint}
        error={fieldErrors.name?.message}
        autoComplete='off'
        className='max-w-xl'
        {...register('name')}
      />
      <SaveCancelActions
        isSaving={renameMutation.isPending}
        onCancel={() => onDone()}
        labels={row}
      />
    </form>
  )
}
