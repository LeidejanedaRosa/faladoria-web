import { useRef, useState } from 'react'

import { isApiError } from '@shared/lib/api'
import type { UseMutationResult } from '@tanstack/react-query'

/** A mutation that takes the id of the item. */
type ByIdMutation<TResult> = UseMutationResult<TResult, Error, string>

interface ListActionsOptions<T, TRemoved, TReactivated> {
  remove: ByIdMutation<TRemoved>
  reactivate: ByIdMutation<TReactivated>
  removedMessage: (item: T) => string
  reactivatedMessage: (item: T) => string
  /** The refusals that refetch the list: the row that opened the dialog may be gone after them. */
  staleCodes: readonly string[]
}

/**
 * Removal (with its confirmation) and reactivation in an admin list, plus what the page says and
 * where focus goes after each. Both take the row out of the list being shown, so focus moves to
 * the list heading instead of falling to <body>.
 */
export const useListActions = <
  T extends { id: string },
  TRemoved = unknown,
  TReactivated = unknown,
>({
  remove,
  reactivate,
  removedMessage,
  reactivatedMessage,
  staleCodes,
}: ListActionsOptions<T, TRemoved, TReactivated>) => {
  const [announcement, setAnnouncement] = useState('')
  const [removalTarget, setRemovalTarget] = useState<T | null>(null)
  const [returnToHeading, setReturnToHeading] = useState(false)
  const listHeadingRef = useRef<HTMLHeadingElement>(null)

  const openRemoval = (item: T) => {
    remove.reset()
    setReturnToHeading(false)
    setRemovalTarget(item)
  }

  const confirmRemoval = () => {
    if (!removalTarget) return
    const item = removalTarget
    remove.mutate(item.id, {
      onSuccess: () => {
        setAnnouncement(removedMessage(item))
        setReturnToHeading(true)
        setRemovalTarget(null)
      },
      onError: error => {
        // The reload can take the row (and its "Remover") away while the dialog shows the reason.
        if (isApiError(error) && staleCodes.includes(error.code)) {
          setReturnToHeading(true)
        }
      },
    })
  }

  const runReactivation = (item: T) =>
    reactivate.mutate(item.id, {
      onSuccess: () => {
        setAnnouncement(reactivatedMessage(item))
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
      isPending: remove.isPending,
      error: remove.error,
      returnFocusRef: returnToHeading ? listHeadingRef : undefined,
    },
    reactivation: {
      run: runReactivation,
      pendingId: reactivate.isPending ? reactivate.variables : undefined,
      error: reactivate.error,
    },
  }
}
