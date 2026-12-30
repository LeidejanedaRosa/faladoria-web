import { useEffect, useRef } from 'react'

import { Button } from '@shared/components/ui'
import { formatDay } from '@shared/utils/formatDay'

import { PLACE_TYPE_LABELS, PLACES_CONTENT } from '../data/placesContent'
import type { OccurrencePlace } from '../services/occurrencePlacesApi'
import { EditPlaceForm } from './forms/EditPlaceForm'

const { list, row } = PLACES_CONTENT

interface PlaceRowProps {
  place: OccurrencePlace
  isEditing: boolean
  onEdit: () => void
  onEditDone: (message?: string) => void
  onSaved: (message: string) => void
  onRemove: () => void
  onReactivate: () => void
  isReactivating: boolean
}

export const PlaceRow = ({
  place,
  isEditing,
  onEdit,
  onEditDone,
  onSaved,
  onRemove,
  onReactivate,
  isReactivating,
}: PlaceRowProps) => {
  const { name, removedAt } = place
  const editButtonRef = useRef<HTMLButtonElement>(null)
  const wasEditingRef = useRef(isEditing)

  // Leaving the edit (saved or cancelled) puts focus back on "Editar", where it started.
  useEffect(() => {
    if (wasEditingRef.current && !isEditing) editButtonRef.current?.focus()
    wasEditingRef.current = isEditing
  }, [isEditing])

  if (isEditing) {
    return (
      <li className='border-b border-slate-100 p-4 last:border-b-0 sm:px-5'>
        <EditPlaceForm place={place} onDone={onEditDone} onSaved={onSaved} />
      </li>
    )
  }

  const details = [PLACE_TYPE_LABELS[place.type], place.neighborhood]
    .filter(Boolean)
    .join(' · ')

  return (
    <li className='flex flex-col gap-3 border-b border-slate-100 p-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:px-5'>
      <div className='flex min-w-0 flex-col gap-0.5'>
        <p className='text-base font-semibold wrap-break-word text-slate-900'>
          {name}
        </p>
        <p className='text-sm wrap-break-word text-slate-700'>{details}</p>
        <p className='text-sm text-slate-600'>
          {removedAt
            ? list.removedOn(formatDay(removedAt))
            : list.addedOn(formatDay(place.addedAt))}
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
