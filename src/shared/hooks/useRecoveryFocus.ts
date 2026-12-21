import { useEffect, useRef, useState } from 'react'

import { isFocusLost } from '@shared/utils/isFocusLost'

type Refetch = () => Promise<{ isSuccess: boolean }>

/**
 * Runs a retry and keeps keyboard and screen-reader users where they were (WCAG 2.4.3, 4.1.3).
 *
 * - While the retry runs, `isRetrying` keeps the error block (and its focused button) mounted.
 *   Without it, TanStack Query puts a query that has no data back to `pending`, the skeleton
 *   replaces the button, and focus falls to <body>, even when the retry then fails.
 * - On success, focus moves to the content that replaced the error, but only to rescue a lost
 *   focus: if the person moved to another control while waiting, it stays there.
 * - A retry can also fail in a way that trying again would not fix (the item is gone): the screen
 *   drops the button for an explanation, and focus moves there too.
 */
export const useRecoveryFocus = <T extends HTMLElement>(refetch: Refetch) => {
  const targetRef = useRef<T>(null)
  const [isRetrying, setIsRetrying] = useState(false)
  // Refs, not state: they only carry facts from the retry to the effect below.
  const retryTriggerRef = useRef<Element | null>(null)
  const endedRef = useRef<'success' | 'failure' | null>(null)

  // Runs after the render that ends the retry, when the content (the target) is mounted.
  useEffect(() => {
    if (isRetrying || !endedRef.current) return
    const trigger = retryTriggerRef.current
    // A failure that kept the button on screen keeps its focus as well.
    const isStillOnButton =
      endedRef.current === 'failure' && trigger?.isConnected
    endedRef.current = null
    retryTriggerRef.current = null
    if (!isStillOnButton && isFocusLost(trigger)) targetRef.current?.focus()
  }, [isRetrying])

  const retry = async () => {
    if (isRetrying) return
    // Safari does not focus a clicked button: there is no button to go back to, only the body.
    const active = document.activeElement
    retryTriggerRef.current = active === document.body ? null : active
    setIsRetrying(true)
    const { isSuccess } = await refetch()
    endedRef.current = isSuccess ? 'success' : 'failure'
    setIsRetrying(false)
  }

  return { targetRef, isRetrying, retry }
}
