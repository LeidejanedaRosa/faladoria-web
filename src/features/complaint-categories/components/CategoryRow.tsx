import { useEffect, useRef } from 'react'

import { Button } from '@shared/components/ui'
import { formatDay } from '@shared/utils/formatDay'

import { CATEGORIES_CONTENT } from '../data/categoriesContent'
import type { Category } from '../services/categoriesApi'
import { RenameCategoryForm } from './forms/RenameCategoryForm'

const { list, row } = CATEGORIES_CONTENT

interface CategoryRowProps {
  category: Category
  isEditing: boolean
  onEdit: () => void
  onEditDone: (message?: string) => void
  onSaved: (message: string) => void
  onRemove: () => void
  onReactivate: () => void
  isReactivating: boolean
}

export const CategoryRow = ({
  category,
  isEditing,
  onEdit,
  onEditDone,
  onSaved,
  onRemove,
  onReactivate,
  isReactivating,
}: CategoryRowProps) => {
  const { name, removedAt } = category
  const editButtonRef = useRef<HTMLButtonElement>(null)
  const wasEditingRef = useRef(isEditing)

  // Leaving the edit (saved or cancelled) puts focus back on "Renomear", where it started.
  useEffect(() => {
    if (wasEditingRef.current && !isEditing) editButtonRef.current?.focus()
    wasEditingRef.current = isEditing
  }, [isEditing])

  if (isEditing) {
    return (
      <li className='border-b border-slate-100 p-4 last:border-b-0 sm:px-5'>
        <RenameCategoryForm
          category={category}
          onDone={onEditDone}
          onSaved={onSaved}
        />
      </li>
    )
  }

  return (
    <li className='flex flex-col gap-3 border-b border-slate-100 p-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:px-5'>
      <div className='flex min-w-0 flex-col gap-0.5'>
        <p className='text-base font-semibold wrap-break-word text-slate-900'>
          {name}
        </p>
        <p className='text-sm text-slate-600'>
          {removedAt
            ? list.removedOn(formatDay(removedAt))
            : list.addedOn(formatDay(category.addedAt))}
        </p>
      </div>
      <div className='flex shrink-0 flex-wrap gap-2'>
        {removedAt ? (
          <Button
            variant='secondary'
            aria-label={row.reactivateLabel(name)}
            isLoading={isReactivating}
            loadingText={row.reactivating}
            onClick={onReactivate}
          >
            {row.reactivate}
          </Button>
        ) : (
          <>
            <Button
              ref={editButtonRef}
              variant='secondary'
              aria-label={row.editLabel(name)}
              onClick={onEdit}
            >
              {row.edit}
            </Button>
            <Button
              variant='secondary'
              aria-label={row.removeLabel(name)}
              onClick={onRemove}
              className='text-red-700'
            >
              {row.remove}
            </Button>
          </>
        )}
      </div>
    </li>
  )
}
