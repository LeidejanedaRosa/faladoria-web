import type { RefObject } from 'react'

import { ConfirmDialog } from '@shared/components/ui'

import { CATEGORIES_CONTENT } from '../data/categoriesContent'
import type { Category } from '../services/categoriesApi'

const { removeDialog } = CATEGORIES_CONTENT

interface RemoveCategoryDialogProps {
  category: Category | null
  isRemoving: boolean
  error?: string
  onConfirm: () => void
  onCancel: () => void
  returnFocusRef?: RefObject<HTMLElement | null>
}

export const RemoveCategoryDialog = ({
  category,
  isRemoving,
  error,
  onConfirm,
  onCancel,
  returnFocusRef,
}: RemoveCategoryDialogProps) => (
  <ConfirmDialog
    isOpen={category !== null}
    title={category ? removeDialog.title(category.name) : ''}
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
