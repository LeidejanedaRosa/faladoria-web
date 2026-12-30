import { NOTES_CONTENT as content } from '../data/notesContent'
import type { ComplaintDetail } from '../services/complaintsApi'
import { formatReceivedAt } from '../utils/formatReceivedAt'
import { notesOf } from '../utils/notesOf'
import { NoteForm } from './forms/NoteForm'

/** Write a note, and read the team's: the ones written with a status change reach the manager. */
export const ComplaintNotes = ({
  complaint,
}: {
  complaint: ComplaintDetail
}) => {
  const notes = notesOf(complaint.timeline)

  return (
    <section aria-labelledby='notes-heading' className='flex flex-col gap-4'>
      <h3 id='notes-heading' className='text-lg font-semibold text-slate-900'>
        {content.heading}
      </h3>
      <NoteForm complaintId={complaint.id} />
      {notes.length === 0 ? (
        <p className='text-base text-slate-600'>{content.empty}</p>
      ) : (
        <ol aria-label={content.listLabel} className='flex flex-col gap-3'>
          {notes.map(({ kind, description, occurredAt, authorName }) => (
            <li
              key={`${occurredAt}-${kind}-${description}`}
              className='flex flex-col gap-1 rounded-2xl bg-slate-50 px-4 py-3'
            >
              <p className='text-sm text-slate-600'>
                {authorName ?? content.removedAccount} ·{' '}
                <time dateTime={occurredAt} className='tabular-nums'>
                  {formatReceivedAt(occurredAt)}
                </time>
              </p>
              <p className='text-base wrap-break-word whitespace-pre-line text-slate-900 lg:text-sm'>
                {description}
              </p>
              {kind === 'statusNote' && (
                <p className='text-sm font-medium text-amber-800'>
                  {content.withStatus}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
