import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import type { ComplaintDetail } from '../services/complaintsApi'
import { formatReceivedAt } from '../utils/formatReceivedAt'
import { DetailList } from './DetailList'

const { detail } = COMPLAINTS_CONTENT

/** The case as the team published it, and every update since, newest first. */
export const ManagerSummary = ({
  complaint,
}: {
  complaint: ComplaintDetail
}) => {
  const { curatedData } = complaint
  const updates = [...complaint.timeline].reverse()

  return (
    <div className='flex flex-col gap-6'>
      <p className='rounded-2xl bg-violet-50 px-5 py-4 text-base wrap-break-word whitespace-pre-line text-slate-900'>
        {curatedData?.description}
      </p>
      <DetailList
        items={[
          { label: detail.category, value: curatedData?.category },
          { label: detail.place, value: curatedData?.occurrencePlace },
          {
            label: detail.complainant,
            value: complaint.contactName ?? detail.nameNotReleased,
          },
        ]}
      />
      {updates.length > 0 && (
        <section
          aria-labelledby='complaint-updates-heading'
          className='flex flex-col gap-4 border-t border-slate-200 pt-6'
        >
          <h3
            id='complaint-updates-heading'
            className='text-base font-semibold text-slate-900'
          >
            {detail.updates}
          </h3>
          <ol className='flex flex-col gap-3'>
            {updates.map(({ kind, description, occurredAt }) => (
              <li
                key={`${occurredAt}-${kind}-${description}`}
                className='flex flex-col gap-1 rounded-2xl bg-slate-50 px-4 py-3'
              >
                <time
                  dateTime={occurredAt}
                  className='text-sm text-slate-600 tabular-nums'
                >
                  {formatReceivedAt(occurredAt)}
                </time>
                <span className='text-base wrap-break-word text-slate-900 lg:text-sm'>
                  {description}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
