import { useRef, useState } from 'react'

import { PLACES_CONTENT } from '../data/placesContent'
import type { OccurrencePlace } from '../services/occurrencePlacesApi'
import { useReactivatePlace, useRemovePlace } from './usePlaceMutations'

const { removeDialog, row } = PLACES_CONTENT

/**
 * Removal (with its confirmation) and reactivation, plus what the page says and where focus goes
 * after each. Both take the row out of the list being shown, so focus moves to the list heading
 * instead of falling to <body>.
 */
export const usePlaceActions = () => {
  const removeMutation = useRemovePlace()
  const reactivateMutation = useReactivatePlace()
  const [announcement, setAnnouncement] = useState('')
  const [removalTarget, setRemovalTarget] = useState<OccurrencePlace | null>(
    null
  )
  const [returnToHeading, setReturnToHeading] = useState(false)
  const listHeadingRef = useRef<HTMLHeadingElement>(null)

  const openRemoval = (place: OccurrencePlace) => {
    removeMutation.reset()
    setReturnToHeading(false)
    setRemovalTarget(place)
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

  const reactivate = ({ id, name }: OccurrencePlace) =>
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
