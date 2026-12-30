import { useState } from 'react'

import { ONGOING_STATUSES } from '../data/statusGroups'
import type {
  ComplaintDetail,
  ComplaintViewer,
} from '../services/complaintsApi'
import { ComplaintAssignee } from './ComplaintAssignee'
import { ComplaintModeration } from './ComplaintModeration'

interface ComplaintTreatmentProps {
  complaint: ComplaintDetail
  viewer: ComplaintViewer
}

/** The "Tratar" tab: who has the case and, while it is unpublished, publish or reject it. */
export const ComplaintTreatment = ({
  complaint,
  viewer,
}: ComplaintTreatmentProps) => {
  // Decided once: moderation stays to say where the case went once it is published or rejected.
  const [startedOpen] = useState(complaint.status === 'open')
  const isOngoing = ONGOING_STATUSES.includes(complaint.status)

  return (
    <div className='flex flex-col gap-8'>
      {isOngoing && <ComplaintAssignee complaint={complaint} viewer={viewer} />}
      {startedOpen && (
        <div className='border-t border-slate-200 pt-6'>
          <ComplaintModeration
            complaint={complaint}
            isAdmin={viewer.role === 'admin'}
          />
        </div>
      )}
    </div>
  )
}
