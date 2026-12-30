import { FieldMessages } from '@shared/components/ui'
import { cn } from '@shared/utils/cn'
import type { UseFormRegisterReturn } from 'react-hook-form'

import { COMPLAINTS_CONTENT } from '../../data/complaintsContent'
import { STATUS_CHANGE_CONTENT as content } from '../../data/statusChangeContent'
import type { StatusTarget } from '../../data/statusGroups'

const ERROR_ID = 'status-target-error'

interface StatusTargetFieldProps {
  options: readonly StatusTarget[]
  registration: UseFormRegisterReturn<'target'>
  error?: string
}

/** Radios, not a select: each status comes with what it means, and "Resolvida" ends the case. */
export const StatusTargetField = ({
  options,
  registration,
  error,
}: StatusTargetFieldProps) => (
  <fieldset
    aria-describedby={error ? ERROR_ID : undefined}
    className='flex flex-col gap-2'
  >
    <legend className='mb-1.5 text-sm font-medium text-slate-800'>
      {content.target}
    </legend>
    <div className='flex flex-col gap-2'>
      {options.map(target => (
        <label
          key={target}
          className={cn(
            'has-[:checked]:border-purple-dark has-[:checked]:bg-lavender-light flex cursor-pointer gap-3 rounded-lg border bg-white p-3',
            error ? 'border-red-600' : 'border-slate-300'
          )}
        >
          <input
            type='radio'
            value={target}
            required
            className='accent-purple-dark mt-1 h-5 w-5 shrink-0'
            {...registration}
          />
          <span className='flex flex-col gap-0.5'>
            <span className='text-base font-semibold text-slate-900'>
              {COMPLAINTS_CONTENT.statuses[target]}
            </span>
            <span className='text-sm text-slate-600'>
              {content.targets[target]}
            </span>
          </span>
        </label>
      ))}
    </div>
    <FieldMessages errorId={ERROR_ID} error={error} />
  </fieldset>
)
