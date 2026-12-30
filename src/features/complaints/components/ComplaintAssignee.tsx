import { useEffect, useRef } from 'react'

import { useTeamMembers } from '@features/users'
import { Button, FormAlert } from '@shared/components/ui'

import { ASSIGNMENT_CONTENT as content } from '../data/assignmentContent'
import { type Assignment, useAssignment } from '../hooks/useAssignment'
import type {
  ComplaintDetail,
  ComplaintViewer,
} from '../services/complaintsApi'
import { assignmentErrorMessage } from '../utils/assignmentErrorMessage'
import { caseCityOf } from '../utils/caseCity'
import { ReassignForm } from './forms/ReassignForm'

interface ComplaintAssigneeProps {
  complaint: ComplaintDetail
  viewer: ComplaintViewer
}

/** Who has the case, in a sentence. The admin also learns when that account was closed. */
const useCurrentText = ({ complaint, viewer }: ComplaintAssigneeProps) => {
  const members = useTeamMembers(viewer.role === 'admin')
  const { assignedTo, assignedToName } = complaint
  if (!assignedTo) return content.nobody
  if (assignedTo === viewer.id) return content.withYou
  const name = assignedToName ?? assignedTo
  const isClosed = members.data?.some(
    member => member.id === assignedTo && member.isDeactivated
  )
  return isClosed ? content.closedAccount(name) : content.withPerson(name)
}

const ClaimButton = ({ claim }: { claim: Assignment['claim'] }) => (
  <div className='flex flex-col items-start gap-2'>
    <Button
      variant='secondary'
      isLoading={claim.isPending}
      loadingText={content.claiming}
      onClick={() => claim.mutate()}
    >
      {content.claim}
    </Button>
    <p className='text-sm text-slate-600'>{content.claimHint}</p>
  </div>
)

/** Take a case nobody has; the admin also passes it to an assistant of its city. */
export const ComplaintAssignee = (props: ComplaintAssigneeProps) => {
  const { complaint, viewer } = props
  const { claim, reassign } = useAssignment(complaint.id)
  const current = useCurrentText(props)
  const currentRef = useRef<HTMLParagraphElement>(null)
  const city = caseCityOf(complaint)
  const isAdmin = viewer.role === 'admin'
  const canClaim = !complaint.assignedTo
  const lostButton = (claim.isSuccess || claim.isError) && !canClaim

  // Taken by the person or by a colleague first, the button is gone: the focus goes to who has it now.
  useEffect(() => {
    if (lostButton) currentRef.current?.focus()
  }, [lostButton])

  return (
    <section aria-labelledby='assignee-heading' className='flex flex-col gap-3'>
      <h3
        id='assignee-heading'
        className='text-lg font-semibold text-slate-900'
      >
        {content.heading}
      </h3>
      <p
        ref={currentRef}
        tabIndex={-1}
        className='text-base text-slate-800 focus:outline-none'
      >
        {current}
      </p>
      <FormAlert message={assignmentErrorMessage(claim.error)} />
      {canClaim && <ClaimButton claim={claim} />}
      {!canClaim && !isAdmin && complaint.assignedTo !== viewer.id && (
        <p className='text-sm text-slate-600'>{content.askAdmin}</p>
      )}
      {isAdmin && city && (
        <ReassignForm
          city={city}
          currentId={complaint.assignedTo}
          reassign={reassign}
        />
      )}
    </section>
  )
}
