import { useState } from 'react'

import { EmptyList, LoadError } from '@shared/components/ui'
import { useRecoveryFocus } from '@shared/hooks/useRecoveryFocus'
import type { ListStatus } from '@shared/utils/listStatus'

import { CATEGORIES_CONTENT } from '../data/categoriesContent'
import { useCategories } from '../hooks/useCategories'
import type { Category } from '../services/categoriesApi'
import { CategoryRow } from './CategoryRow'

const { list } = CATEGORIES_CONTENT

interface CategoryListProps {
  status: ListStatus
  onAnnounce: (message: string) => void
  onRemove: (category: Category) => void
  onReactivate: (category: Category) => void
  reactivatingId?: string
}

const ListSkeleton = () => (
  <output className='block rounded-xl border border-slate-200 bg-white'>
    <span className='sr-only'>{list.loading}</span>
    {[0, 1, 2].map(item => (
      <span
        key={item}
        aria-hidden='true'
        className='flex flex-col gap-2 border-b border-slate-100 p-4 last:border-b-0 sm:px-5'
      >
        <span className='h-5 w-48 animate-pulse rounded bg-slate-200 motion-reduce:animate-none' />
        <span className='h-4 w-32 animate-pulse rounded bg-slate-100 motion-reduce:animate-none' />
      </span>
    ))}
  </output>
)

export const CategoryList = ({
  status,
  onAnnounce,
  onRemove,
  onReactivate,
  reactivatingId,
}: CategoryListProps) => {
  // The list owns its query (the page reads the same cache for the counts), so the focus rescue
  // sees the data in the same render the retry ends.
  const {
    data: categories,
    isPending,
    isError,
    refetch,
  } = useCategories(status)
  const { targetRef, isRetrying, retry } =
    useRecoveryFocus<HTMLElement>(refetch)
  // One target for both outcomes of a retry: the rows, or the message that there are none.
  const focusTarget = (node: HTMLElement | null) => {
    targetRef.current = node
  }
  // One row in edit at a time: opening another closes the first.
  const [editingId, setEditingId] = useState<string | null>(null)

  if (isRetrying || isError) {
    return (
      <LoadError
        message={list.loadError}
        isRetrying={isRetrying}
        onRetry={() => void retry()}
      />
    )
  }
  if (isPending) return <ListSkeleton />

  if (categories.length === 0) {
    return (
      <EmptyList ref={focusTarget}>
        {status === 'active' ? list.emptyActive : list.emptyRemoved}
      </EmptyList>
    )
  }

  return (
    <ul
      ref={focusTarget}
      tabIndex={-1}
      className='rounded-xl border border-slate-200 bg-white'
    >
      {categories.map(category => (
        <CategoryRow
          key={category.id}
          category={category}
          isEditing={editingId === category.id}
          onEdit={() => setEditingId(category.id)}
          onEditDone={message => {
            setEditingId(null)
            if (message) onAnnounce(message)
          }}
          onSaved={onAnnounce}
          onRemove={() => onRemove(category)}
          onReactivate={() => onReactivate(category)}
          isReactivating={reactivatingId === category.id}
        />
      ))}
    </ul>
  )
}
