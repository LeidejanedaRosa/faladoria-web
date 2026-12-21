import { cn } from '@shared/utils/cn'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import type { ConversationEntry } from '../utils/conversationOf'
import { formatReceivedAt } from '../utils/formatReceivedAt'

const { conversation: content, faladoriaTeam } = COMPLAINTS_CONTENT

interface ConversationThreadProps {
  entries: readonly ConversationEntry[]
  personName?: string
}

const When = ({ at }: { at: string }) => (
  <time dateTime={at}>{formatReceivedAt(at)}</time>
)

const Bubble = ({
  entry,
  personName,
}: {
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
      <p
        className={cn(
          'rounded-2xl px-4 py-3 text-base wrap-break-word whitespace-pre-line lg:text-sm',
          fromTeam
            ? 'rounded-tr-sm bg-violet-100 text-slate-900'
            : 'rounded-tl-sm bg-slate-100 text-slate-900',
          entry.kind === 'attachment' && 'text-slate-600 italic'
        )}
      >
        {entry.kind === 'attachment' ? content.attachment : entry.text}
      </p>
    </div>
  )
}

/** The messages, oldest first: the person on the left, the team on the right. */
export const ConversationThread = ({
  entries,
  personName = content.person,
}: ConversationThreadProps) => (
  <ol aria-label={content.messagesLabel} className='flex flex-col gap-4'>
    {entries.map(entry => (
      <li key={`${entry.kind}-${entry.at}`} className='flex flex-col'>
        <Bubble entry={entry} personName={personName} />
      </li>
    ))}
  </ol>
)
