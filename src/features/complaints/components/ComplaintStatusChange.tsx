import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import { STATUS_CHANGE_CONTENT as content } from '../data/statusChangeContent'
import { NEXT_STATUSES } from '../data/statusGroups'
import {
  type StatusChangeMutation,
  useStatusChange,
} from '../hooks/useStatusChange'
import type {
  ComplaintDetail,
  ComplaintViewer,
} from '../services/complaintsApi'
import { ActionOutcome } from './ActionOutcome'
import { StatusChangeForm } from './forms/StatusChangeForm'

interface ComplaintStatusChangeProps {
  complaint: ComplaintDetail
  viewer: ComplaintViewer
}

const { statuses } = COMPLAINTS_CONTENT

/** The API takes a change from an assistant only on her own case (F273). */
const blockedText = ({ complaint, viewer }: ComplaintStatusChangeProps) => {
  if (viewer.role !== 'assistant' || complaint.assignedTo === viewer.id) {
    return undefined
  }
  return complaint.assignedTo ? content.colleagueHasIt : content.notYours
}

const outcomeOf = (mutation: StatusChangeMutation, isSecret: boolean) =>
  mutation.variables
    ? `${content.changed(statuses[mutation.variables.target])} ${
        isSecret ? content.changedSecrecy : content.changedPublic
      }`
    : ''

/** Move a published case on. Here, and not in the form: a final status takes the form away, and
 * the result kept in it would go with it. */
export const ComplaintStatusChange = (props: ComplaintStatusChangeProps) => {
  const { complaint } = props
  const mutation = useStatusChange(complaint.id)
  const options = NEXT_STATUSES[complaint.status]
  const isSecret = complaint.publicMessageHandling === 'replacedByStandardText'
  const blocked = blockedText(props)
  if (!mutation.isSuccess && options.length === 0) return null

  return (
    <section
      aria-labelledby='status-change-heading'
      className='flex flex-col gap-4'
    >
      <h3
        id='status-change-heading'
        className='text-lg font-semibold text-slate-900'
      >
        {content.heading}
      </h3>
      {mutation.isSuccess && (
        // key: a second change mounts it again, so the focus comes back to the new result.
        <ActionOutcome
          key={mutation.submittedAt}
          message={outcomeOf(mutation, isSecret)}
        />
      )}
      {options.length > 0 && (
        <p className='text-base text-slate-800'>
          {content.now} <strong>{statuses[complaint.status]}</strong>
        </p>
      )}
      {options.length > 0 && blocked && (
        <p className='text-sm text-slate-600'>{blocked}</p>
      )}
      {options.length > 0 && !blocked && (
        <StatusChangeForm
          options={options}
          mutation={mutation}
          isSecret={isSecret}
        />
      )}
    </section>
  )
}
