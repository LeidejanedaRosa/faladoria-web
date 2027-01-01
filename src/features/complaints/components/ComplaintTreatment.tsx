import { useState } from 'react'

import { ONGOING_STATUSES } from '../data/statusGroups'
import type {
  ComplaintDetail,
  ComplaintViewer,
} from '../services/complaintsApi'
import { ComplaintAssignee } from './ComplaintAssignee'
import { ComplaintCorrection } from './ComplaintCorrection'
import { ComplaintModeration } from './ComplaintModeration'
import { ComplaintNotes } from './ComplaintNotes'
import { ComplaintStatusChange } from './ComplaintStatusChange'
import { IdentitySharing } from './IdentitySharing'

interface ComplaintTreatmentProps {
  complaint: ComplaintDetail
  viewer: ComplaintViewer
}

/**
 * The "Tratar" tab. The team sees who has the case; then, on a case that opened unpublished,
 * publish or reject it, and on a published one, move it on, and the admin corrects its
 * classification; then the person's name for the manager, when she asked for secrecy, and the
 * team's notes. A resolved case keeps only the correction and the notes. The manager only moves
 * it on.
 */
export const ComplaintTreatment = ({
  complaint,
  viewer,
}: ComplaintTreatmentProps) => {
  // Decided once: each part stays to say what it did, even after the case moved past it.
  const [startedOpen] = useState(complaint.status === 'open')
  const [startedResolved] = useState(complaint.status === 'resolved')
  const isTeam = viewer.role !== 'manager'
  const isOngoing = ONGOING_STATUSES.includes(complaint.status)

  return (
    <div className='flex flex-col gap-8 [&>*+*]:border-t [&>*+*]:border-slate-200 [&>*+*]:pt-6'>
      {isTeam && isOngoing && (
        <ComplaintAssignee complaint={complaint} viewer={viewer} />
      )}
      {startedOpen ? (
        <ComplaintModeration
          complaint={complaint}
          isAdmin={viewer.role === 'admin'}
        />
      ) : (
        <ComplaintStatusChange complaint={complaint} viewer={viewer} />
      )}
      {!startedOpen && viewer.role === 'admin' && (
        <ComplaintCorrection complaint={complaint} />
      )}
      {isTeam && complaint.isAnonymous && !startedResolved && (
        <IdentitySharing complaint={complaint} />
      )}
      {isTeam && <ComplaintNotes complaint={complaint} />}
    </div>
  )
}
