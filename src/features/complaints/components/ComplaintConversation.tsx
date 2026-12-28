import { useEffect, useRef, useState } from 'react'

import { FormAlert, StatusMessage } from '@shared/components/ui'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import { useMarkAsRead } from '../hooks/useMarkAsRead'
import { useSendInvite } from '../hooks/useSendInvite'
import { useSendMessage } from '../hooks/useSendMessage'
import type { ComplaintDetail } from '../services/complaintsApi'
import { conversationOf } from '../utils/conversationOf'
import { inviteErrorMessage } from '../utils/inviteErrorMessage'
import { sendErrorMessage } from '../utils/sendErrorMessage'
import { ConversationReply } from './ConversationReply'
import { ConversationThread } from './ConversationThread'

const { conversation: content } = COMPLAINTS_CONTENT

interface ComplaintConversationProps {
  complaint: ComplaintDetail
  /** The tab is on screen. Hidden tabs stay mounted, so this is when to bring the end into view. */
  isShown: boolean
}

/** The WhatsApp conversation with the person, and the reply box below it. Like any chat, it
 * opens at the latest message, right above where the answer is written. */
export const ComplaintConversation = ({
  complaint,
  isShown,
}: ComplaintConversationProps) => {
  const endRef = useRef<HTMLDivElement>(null)
  // Kept here, not in the reply box: a closed window swaps the box for a notice, and the text
  // must still be there when the person answers and the box comes back.
  const [draft, setDraft] = useState('')
  const [outcome, setOutcome] = useState({ text: '', isHeard: false })
  const say = (text: string, isHeard = false) => setOutcome({ text, isHeard })
  const replyRef = useRef<HTMLDivElement>(null)
  const send = useSendMessage(complaint)
  const invite = useSendInvite(complaint)
  useMarkAsRead(complaint, isShown)

  useEffect(() => {
    if (isShown) endRef.current?.scrollIntoView({ block: 'end' })
  }, [isShown])

  const onSend = (text: string) => {
    say('')
    invite.reset()
    send.mutate(text, {
      onSuccess: result => {
        // Only what went out is cleared: the person may already be writing the next one.
        setDraft(current => (current.trim() === text ? '' : current))
        say(result ? content.sentPending : content.sent)
      },
    })
  }

  const onInvite = () => {
    say('')
    send.reset()
    invite.mutate(undefined, {
      // The reload brings the "Convite enviado" notice: only the 202 has more to say on screen.
      onSuccess: result =>
        result ? say(content.invitedPending) : say(content.invited, true),
      // The reload swaps the button for a notice (or for the reply field): the focus would fall
      // to the page, so it waits on the reply area, which stays.
      onSettled: () => replyRef.current?.focus(),
    })
  }

  const failure =
    (send.isError && sendErrorMessage(send.error)) ||
    (invite.isError && inviteErrorMessage(invite.error)) ||
    undefined

  return (
    <div ref={endRef} className='flex flex-col gap-6'>
      <ConversationThread
        entries={conversationOf(complaint)}
        personName={complaint.contactName}
      />
      {complaint.citizenMessaging && (
        <div
          ref={replyRef}
          tabIndex={-1}
          className='flex flex-col gap-3 border-t border-slate-200 pt-5 focus:outline-none'
        >
          <StatusMessage
            message={outcome.text}
            isScreenReaderOnly={outcome.isHeard}
          />
          <FormAlert message={failure} />
          <ConversationReply
            messaging={complaint.citizenMessaging}
            draft={draft}
            onDraftChange={setDraft}
            onSend={onSend}
            isSending={send.isPending}
            onInvite={onInvite}
            isInviting={invite.isPending}
          />
        </div>
      )}
    </div>
  )
}
