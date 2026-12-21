import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import type { ComplaintDetail } from '../services/complaintsApi'
import { assigneeOf, informedPlaceOf } from '../utils/describeComplaint'
import { formatPhone } from '../utils/formatPhone'
import { formatReceivedAt } from '../utils/formatReceivedAt'
import { DetailList } from './DetailList'

const { detail, ...content } = COMPLAINTS_CONTENT

interface TeamSummaryProps {
  complaint: ComplaintDetail
  viewerId: string
}

/** What the person wrote, who they are, and how the team classified the case. */
export const TeamSummary = ({ complaint, viewerId }: TeamSummaryProps) => {
  const { curatedData } = complaint

  return (
    <div className='flex flex-col gap-6'>
      <figure className='flex flex-col gap-2 rounded-2xl bg-violet-50 px-5 py-4'>
        <blockquote className='text-base wrap-break-word whitespace-pre-line text-slate-900'>
          “{complaint.rawMessage}”
        </blockquote>
        <figcaption className='text-sm text-slate-600'>
          {complaint.contactName ?? content.noName} ·{' '}
          <time dateTime={complaint.receivedAt}>
            {formatReceivedAt(complaint.receivedAt)}
          </time>
        </figcaption>
      </figure>
      {complaint.isAnonymous && (
        <p className='rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-base text-amber-900 lg:text-sm'>
          {complaint.identitySharedWithManager
            ? detail.nameShared
            : detail.nameKept}
        </p>
      )}
      <DetailList
        items={[
          { label: detail.informedCity, value: informedPlaceOf(complaint) },
          {
            label: detail.phone,
            value: complaint.phone && formatPhone(complaint.phone),
          },
          {
            label: content.columns.assignee,
            value: assigneeOf(complaint, viewerId),
          },
        ]}
      />
      {curatedData && (
        <section
          aria-labelledby='complaint-sent-heading'
          className='flex flex-col gap-4 border-t border-slate-200 pt-6'
        >
          <h3
            id='complaint-sent-heading'
            className='text-base font-semibold text-slate-900'
          >
            {detail.managerSees}
          </h3>
          <p className='text-base wrap-break-word whitespace-pre-line text-slate-800 lg:text-sm'>
            {curatedData.description}
          </p>
          <DetailList
            items={[
              { label: detail.category, value: curatedData.category },
              { label: detail.place, value: curatedData.occurrencePlace },
            ]}
          />
        </section>
      )}
    </div>
  )
}
