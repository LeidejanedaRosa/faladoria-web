import { type FormEvent, useId, useRef, useState } from 'react'

import { Button, FieldMessages } from '@shared/components/ui'
import { cn } from '@shared/utils/cn'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import type { CitizenMessaging } from '../services/complaintsApi'
import { formatReceivedAt } from '../utils/formatReceivedAt'

const { conversation: content } = COMPLAINTS_CONTENT

interface ConversationReplyProps {
  messaging: CitizenMessaging
  draft: string
  onDraftChange: (draft: string) => void
  onSend: (text: string) => void
  isSending: boolean
  onInvite: () => void
  isInviting: boolean
  now?: Date
}

const Notice = ({ children }: { children: string }) => (
  <p className='rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-base text-amber-900 lg:text-sm'>
    {children}
  </p>
)

/** Past the 24 hours: invite the person back, or wait for the invitation already out. */
const WindowClosed = ({
  hasPendingInvite,
  onInvite,
  isInviting,
}: {
  hasPendingInvite: boolean
  onInvite: () => void
  isInviting: boolean
}) => {
  if (hasPendingInvite) return <Notice>{content.invitePending}</Notice>
  return (
    <div className='flex flex-col items-start gap-3'>
      <Notice>{content.windowClosed}</Notice>
      <Button
        variant='secondary'
        onClick={onInvite}
        isLoading={isInviting}
        loadingText={content.inviting}
      >
        {content.sendInvite}
      </Button>
    </div>
  )
}

/** Where the team answers. WhatsApp takes free text only within 24 hours of the person's last
 * message; past that, the person has to be invited back first. */
export const ConversationReply = ({
  messaging,
  draft,
  onDraftChange,
  onSend,
  isSending,
  onInvite,
  isInviting,
  now = new Date(),
}: ConversationReplyProps) => {
  const fieldId = useId()
  const hintId = useId()
  const errorId = useId()
  const fieldRef = useRef<HTMLTextAreaElement>(null)
  const [error, setError] = useState('')
  const isOpen = now < new Date(messaging.freeTextWindowClosesAt)

  if (!isOpen) {
    return (
      <WindowClosed
        hasPendingInvite={messaging.hasPendingInvite}
        onInvite={onInvite}
        isInviting={isInviting}
      />
    )
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text) {
      setError(content.emptyReply)
      fieldRef.current?.focus()
      return
    }
    setError('')
    onSend(text)
  }

  return (
    <form noValidate className='flex flex-col gap-2' onSubmit={submit}>
      <label
        htmlFor={fieldId}
        className='text-base font-semibold text-slate-900 lg:text-sm'
      >
        {content.replyLabel}
      </label>
      <textarea
        ref={fieldRef}
        id={fieldId}
        value={draft}
        onChange={event => onDraftChange(event.target.value)}
        aria-describedby={error ? `${errorId} ${hintId}` : hintId}
        aria-invalid={error ? true : undefined}
        rows={3}
        maxLength={4096}
        className={cn(
          'focus:border-purple-dark focus:ring-purple-dark w-full rounded-lg border px-3 py-2 text-base text-slate-900 focus:ring-2 focus:outline-none',
          error ? 'border-red-700' : 'border-slate-300'
        )}
      />
      <FieldMessages errorId={errorId} error={error} />
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <p id={hintId} className='text-sm text-slate-600'>
          {content.replyHint(
            formatReceivedAt(messaging.freeTextWindowClosesAt)
          )}
        </p>
        <Button
          type='submit'
          isLoading={isSending}
          loadingText={content.sending}
        >
          {content.send}
        </Button>
      </div>
    </form>
  )
}
