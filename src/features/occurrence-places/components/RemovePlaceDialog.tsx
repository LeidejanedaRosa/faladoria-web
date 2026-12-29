import type { RefObject } from 'react'

import { ConfirmDialog } from '@shared/components/ui'

import { PLACES_CONTENT } from '../data/placesContent'
import type { OccurrencePlace } from '../services/occurrencePlacesApi'

const { removeDialog } = PLACES_CONTENT

interface RemovePlaceDialogProps {
  place: OccurrencePlace | null
  isRemoving: boolean
  error?: string
  onConfirm: () => void
  onCancel: () => void
  returnFocusRef?: RefObject<HTMLElement | null>
}

export const RemovePlaceDialog = ({
  place,
  isRemoving,
  error,
  onConfirm,
  onCancel,
  returnFocusRef,
}: RemovePlaceDialogProps) => (
  <ConfirmDialog
    isOpen={place !== null}
    title={place ? removeDialog.title(place.name) : ''}
    confirmLabel={removeDialog.confirm}
    confirmingLabel={removeDialog.confirming}
    cancelLabel={removeDialog.cancel}
    isConfirming={isRemoving}
    error={error}
    onConfirm={onConfirm}
    onCancel={onCancel}
    returnFocusRef={returnFocusRef}
  >
    <p>{removeDialog.consequence}</p>
    <p>{removeDialog.keepsOld}</p>
    <p>{removeDialog.undo}</p>
  </ConfirmDialog>
)
