import { cn } from '@shared/utils/cn'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import type { ComplaintDetail } from '../services/complaintsApi'
import { type ConversationEntry, conversationOf } from '../utils/conversationOf'
import { formatReceivedAt } from '../utils/formatReceivedAt'
import { ConversationAttachment } from './ConversationAttachment'

const { conversation: content, faladoriaTeam } = COMPLAINTS_CONTENT

interface ConversationThreadProps {
  complaint: ComplaintDetail
}

const When = ({ at }: { at: string }) => (
  <time dateTime={at}>{formatReceivedAt(at)}</time>
)

const BUBBLE = 'rounded-2xl px-4 py-3 text-base wrap-break-word lg:text-sm'

const Bubble = ({
  complaintId,
  entry,
  personName,
}: {
  complaintId: string
  entry: ConversationEntry
  personName: string
}) => {
  if (entry.kind === 'invite') {
    return (
      <p className='self-center text-center text-sm text-slate-600'>
        {content.invite(entry.author)} · <When at={entry.at} />
      </p>
    )
  }

  const fromTeam = entry.kind === 'team'
  const from = fromTeam ? (entry.author ?? faladoriaTeam) : personName

  return (
    <div
      className={cn(
        'flex max-w-[85%] flex-col gap-1',
        fromTeam ? 'items-end self-end' : 'items-start'
      )}
    >
      <p className='text-sm text-slate-600'>
        {from} · <When at={entry.at} />
      </p>
      {entry.kind === 'attachment' ? (
        <div
          className={cn(BUBBLE, 'rounded-tl-sm bg-slate-100 text-slate-900')}
        >
          <ConversationAttachment
            complaintId={complaintId}
            attachment={entry.attachment}
            personName={personName}
          />
        </div>
      ) : (
        <p
          className={cn(
            BUBBLE,
            'whitespace-pre-line',
            fromTeam
              ? 'rounded-tr-sm bg-violet-100 text-slate-900'
              : 'rounded-tl-sm bg-slate-100 text-slate-900'
          )}
        >
          {entry.text}
        </p>
      )}
    </div>
  )
}

/** The messages, oldest first: the person on the left, the team on the right. */
export const ConversationThread = ({ complaint }: ConversationThreadProps) => {
  const personName = complaint.contactName ?? content.person
  return (
    <ol aria-label={content.messagesLabel} className='flex flex-col gap-4'>
      {conversationOf(complaint).map(entry => (
        <li key={`${entry.kind}-${entry.at}`} className='flex flex-col'>
          <Bubble
            complaintId={complaint.id}
            entry={entry}
            personName={personName}
          />
        </li>
      ))}
    </ol>
  )
}
