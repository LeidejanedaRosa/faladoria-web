import { useEffect, useId } from 'react'

import { zodResolver } from '@hookform/resolvers/zod'
import { Button, FormAlert, TextField } from '@shared/components/ui'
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
}

export const RenameCategoryForm = ({
  category,
  onDone,
}: RenameCategoryFormProps) => {
  const {
    register,
    handleSubmit,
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

  const onSubmit = ({ name }: CategoryNameValues) =>
    renameMutation.mutate(
      { categoryId: category.id, name },
      {
        onSuccess: () => onDone(row.renamed(category.name, name)),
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
      <div className='flex flex-wrap gap-3'>
        <Button
          type='submit'
          isLoading={renameMutation.isPending}
          loadingText={row.saving}
        >
          {row.save}
        </Button>
        <Button variant='secondary' onClick={() => onDone()}>
          {row.cancel}
        </Button>
      </div>
    </form>
  )
}
