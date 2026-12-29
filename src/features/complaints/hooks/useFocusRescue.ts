import { useEffect, useRef } from 'react'

import { isFocusLost } from '@shared/utils/isFocusLost'

/**
 * Keeps the keyboard in place when a reload swaps the control that had the focus. `watch()` is
 * called as the person sends (a reply or an invitation): if the redraw that follows removes that
 * control (a 409 turns the form into the closed-window notice), the focus would fall to the page,
 * so it moves to the area, which stays. If the person moved on meanwhile, or the control is still
 * there, the focus is left alone (as useRecoveryFocus does).
 */
export const useFocusRescue = <T extends HTMLElement>(isBusy: boolean) => {
  const areaRef = useRef<T>(null)
  const triggerRef = useRef<Element | null>(null)

  // After every render: the swap happens in the render that follows the reload, not when the
  // request settles. While busy, a disabled button may hold or drop the focus: wait.
  useEffect(() => {
    const trigger = triggerRef.current
    if (!trigger || isBusy) return
    if (trigger.isConnected) {
      if (document.activeElement !== trigger) triggerRef.current = null
      return
    }
    triggerRef.current = null
    if (isFocusLost(trigger)) areaRef.current?.focus()
  })

  const watch = () => {
    triggerRef.current = document.activeElement
  }

  return { areaRef, watch }
}
