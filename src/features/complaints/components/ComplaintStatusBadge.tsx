import { cn } from '@shared/utils/cn'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import type { ComplaintStatus } from '../services/complaintsApi'

const TONES: Record<ComplaintStatus, string> = {
  open: 'border-blue-200 bg-blue-50 text-blue-900',
  inReview: 'border-amber-300 bg-amber-50 text-amber-900',
  inProgress: 'border-violet-200 bg-violet-50 text-violet-900',
  resolved: 'border-green-200 bg-green-50 text-green-900',
  unresolved: 'border-slate-300 bg-slate-100 text-slate-700',
  rejected: 'border-red-200 bg-red-50 text-red-800',
  outOfServiceArea: 'border-red-200 bg-red-50 text-red-800',
}

/** The word carries the meaning; the color only helps (WCAG 1.4.1). */
export const ComplaintStatusBadge = ({
  status,
}: {
  status: ComplaintStatus
}) => (
  <span
    className={cn(
      'inline-flex w-fit rounded-md border px-2 py-0.5 text-sm font-medium',
      TONES[status]
    )}
  >
    {COMPLAINTS_CONTENT.statuses[status]}
  </span>
)
