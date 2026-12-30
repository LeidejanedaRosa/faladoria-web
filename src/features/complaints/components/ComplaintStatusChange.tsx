import type { ReactNode } from 'react'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import { STATUS_CHANGE_CONTENT as content } from '../data/statusChangeContent'
import { NEXT_STATUSES } from '../data/statusGroups'
import {
  type StatusChangeMutation,
  useStatusChange,
} from '../hooks/useStatusChange'
import type {
  ComplaintDetail,
  ComplaintStatus,
  ComplaintViewer,
} from '../services/complaintsApi'
import { ActionOutcome } from './ActionOutcome'
import { StatusChangeForm } from './forms/StatusChangeForm'
import { RefusedChange } from './RefusedChange'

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

/** Where the case is, and the form, or why this person cannot change it. */
const CurrentStatus = ({
  status,
  blocked,
  form,
}: {
  status: ComplaintStatus
  blocked: string | undefined
  form: ReactNode
}) => (
  <>
    <p className='text-base text-slate-800'>
      {content.now} <strong>{statuses[status]}</strong>
    </p>
    {blocked ? <p className='text-sm text-slate-600'>{blocked}</p> : form}
  </>
)

/** Move a published case on. Here, and not in the form: a final status takes the form away, and
 * the result kept in it would go with it. */
export const ComplaintStatusChange = (props: ComplaintStatusChangeProps) => {
  const { complaint } = props
  const mutation = useStatusChange(complaint.id)
  const options = NEXT_STATUSES[complaint.status]
  const isSecret = complaint.publicMessageHandling === 'replacedByStandardText'
  const blocked = blockedText(props)
  // A refusal that came back with the case moved on: the form is gone, so it is said here.
  const isRefused =
    mutation.isError && (options.length === 0 || Boolean(blocked))
  if (!mutation.isSuccess && !isRefused && options.length === 0) return null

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
      {isRefused && (
        <RefusedChange key={mutation.submittedAt} mutation={mutation} />
      )}
      {options.length > 0 && (
        <CurrentStatus
          status={complaint.status}
          blocked={blocked}
          form={
            <StatusChangeForm
              options={options}
              mutation={mutation}
              isSecret={isSecret}
            />
          }
        />
      )}
    </section>
  )
}
