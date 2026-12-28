import { useEffect, useRef } from 'react'

import { isFocusLost } from '@shared/utils/isFocusLost'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import type { ComplaintDetail } from '../services/complaintsApi'
import { useSendInvite } from './useSendInvite'

const { conversation: content } = COMPLAINTS_CONTENT

/**
 * The "Enviar convite" button: sends it, tells how it went, and keeps the keyboard in place. The
 * reload after the answer may swap the button for a notice (or for the reply field), and the
 * focus would fall to the page: it then moves to the reply area, which stays. If the person moved
 * on meanwhile, or the button is still there, the focus is left alone (as useRecoveryFocus does).
 */
export const useInviteFlow = (
  complaint: ComplaintDetail,
  say: (text: string, isScreenReaderOnly?: boolean) => void
) => {
  const invite = useSendInvite(complaint)
  const replyRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<Element | null>(null)

  // After every render: the swap happens in the render that follows the reload, not when the
  // request settles.
  useEffect(() => {
    const trigger = triggerRef.current
    if (!trigger || invite.isPending) return
    if (trigger.isConnected) {
      if (document.activeElement !== trigger) triggerRef.current = null
      return
    }
    triggerRef.current = null
    if (isFocusLost(trigger)) replyRef.current?.focus()
  })

  const onInvite = () => {
    triggerRef.current = document.activeElement
    say('')
    invite.mutate(undefined, {
      // The reload brings the "Convite enviado" notice: only the 202 has more to say on screen.
      onSuccess: result =>
        result ? say(content.invitedPending) : say(content.invited, true),
    })
  }

  return { invite, onInvite, replyRef }
}
