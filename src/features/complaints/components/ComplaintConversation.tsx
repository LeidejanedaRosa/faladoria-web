import { useEffect, useRef, useState } from 'react'

import { FormAlert, StatusMessage } from '@shared/components/ui'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import { useFocusRescue } from '../hooks/useFocusRescue'
import { useInviteFlow } from '../hooks/useInviteFlow'
import { useMarkAsRead } from '../hooks/useMarkAsRead'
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
  const send = useSendMessage(complaint)
  const { invite, onInvite } = useInviteFlow(complaint, (text, isHeard) => {
    send.reset()
    say(text, isHeard)
  })
  const rescue = useFocusRescue<HTMLDivElement>(
    send.isPending || invite.isPending
  )
  useMarkAsRead(complaint, isShown)

  useEffect(() => {
    if (isShown) endRef.current?.scrollIntoView({ block: 'end' })
  }, [isShown])

  const onSend = (text: string) => {
    rescue.watch()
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
          ref={rescue.areaRef}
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
            onDraftChange={text => {
              // Each keystroke redraws against the deadline: the form may give way under the field.
              rescue.watch()
              setDraft(text)
            }}
            onSend={onSend}
            isSending={send.isPending}
            onInvite={() => {
              rescue.watch()
              onInvite()
            }}
            isInviting={invite.isPending}
          />
        </div>
      )}
    </div>
  )
}
