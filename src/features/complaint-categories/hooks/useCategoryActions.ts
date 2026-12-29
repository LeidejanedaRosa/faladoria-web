import { useRef, useState } from 'react'

import { CATEGORIES_CONTENT } from '../data/categoriesContent'
import type { Category } from '../services/categoriesApi'
import {
  useReactivateCategory,
  useRemoveCategory,
} from './useCategoryMutations'

const { removeDialog, row } = CATEGORIES_CONTENT

/**
 * Removal (with its confirmation) and reactivation, plus what the page says and where focus goes
 * after each. Both take the row out of the list being shown, so focus moves to the list heading
 * instead of falling to <body>.
 */
export const useCategoryActions = () => {
  const removeMutation = useRemoveCategory()
  const reactivateMutation = useReactivateCategory()
  const [announcement, setAnnouncement] = useState('')
  const [removalTarget, setRemovalTarget] = useState<Category | null>(null)
  const [returnToHeading, setReturnToHeading] = useState(false)
  const listHeadingRef = useRef<HTMLHeadingElement>(null)

  const openRemoval = (category: Category) => {
    removeMutation.reset()
    setReturnToHeading(false)
    setRemovalTarget(category)
  }

  const confirmRemoval = () => {
    if (!removalTarget) return
    const { id, name } = removalTarget
    removeMutation.mutate(id, {
      onSuccess: () => {
        setAnnouncement(removeDialog.removed(name))
        setReturnToHeading(true)
        setRemovalTarget(null)
      },
    })
  }

  const reactivate = ({ id, name }: Category) =>
    reactivateMutation.mutate(id, {
      onSuccess: () => {
        setAnnouncement(row.reactivated(name))
        listHeadingRef.current?.focus()
      },
    })

  return {
    announcement,
    announce: setAnnouncement,
    listHeadingRef,
    removal: {
      target: removalTarget,
      open: openRemoval,
      cancel: () => setRemovalTarget(null),
      confirm: confirmRemoval,
      isPending: removeMutation.isPending,
      error: removeMutation.error,
      returnFocusRef: returnToHeading ? listHeadingRef : undefined,
    },
    reactivation: {
      run: reactivate,
      pendingId: reactivateMutation.isPending
        ? reactivateMutation.variables
        : undefined,
      error: reactivateMutation.error,
    },
  }
}
