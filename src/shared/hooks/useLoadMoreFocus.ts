import { useEffect, useRef } from 'react'

import { isFocusLost } from '@shared/utils/isFocusLost'

interface LoadMoreState {
  count: number
  isFetchingNextPage: boolean
  hasNextPage: boolean
}

/**
 * "Load more" may leave with the last page: once the page is on screen (the fetch resolves before
 * React draws it), focus goes to the first item it brought, or, if it brought none, to the end
 * message that replaced the button (the list itself when there is no message). Only to rescue a
 * lost focus, as useRecoveryFocus does: if the person moved to another control while waiting, it
 * stays there. The targets need `tabIndex={-1}`.
 */
export const useLoadMoreFocus = <T extends HTMLElement = HTMLDivElement>({
  count,
  isFetchingNextPage,
  hasNextPage,
}: LoadMoreState) => {
  const listRef = useRef<T>(null)
  const endRef = useRef<HTMLParagraphElement>(null)
  const firstNewIndex = useRef<number | null>(null)
  const trigger = useRef<Element | null>(null)

  useEffect(() => {
    const index = firstNewIndex.current
    if (index === null || isFetchingNextPage) return
    firstNewIndex.current = null
    const focusWasLost = isFocusLost(trigger.current)
    trigger.current = null
    if (!focusWasLost) return
    if (count > index)
      listRef.current?.querySelectorAll('li').item(index)?.focus()
    else if (!hasNextPage) (endRef.current ?? listRef.current)?.focus()
  }, [count, isFetchingNextPage, hasNextPage])

  return {
    listRef,
    endRef,
    onLoadMore: (shown: number) => {
      firstNewIndex.current = shown
      trigger.current = document.activeElement
    },
  }
}
