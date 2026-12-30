import { useEffect, useRef } from 'react'

import { WarningIcon } from '@shared/components/ui/icons'

import { STATUS_CHANGE_CONTENT as content } from '../data/statusChangeContent'
import type { StatusChangeMutation } from '../hooks/useStatusChange'
import {
  identityLeakMessage,
  statusChangeErrorMessage,
} from '../utils/statusChangeErrorMessage'

const Draft = ({ label, text }: { label: string; text: string }) => (
  <div className='flex flex-col gap-1'>
    <p className='text-sm font-medium text-slate-600'>{label}</p>
    <p className='rounded-lg bg-slate-50 px-4 py-3 text-base wrap-break-word whitespace-pre-line text-slate-900'>
      {text}
    </p>
  </div>
)

/**
 * A change the API refused while the case moved on (another person resolved it, or the assistant
 * no longer has it): the form went away with its button. The reason takes the focus, and what was
 * written stays to be read and copied, with nothing to send it again.
 */
export const RefusedChange = ({
  mutation,
}: {
  mutation: StatusChangeMutation
}) => {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => ref.current?.focus(), [])
  const { error, variables } = mutation

  return (
    <div className='flex flex-col gap-3'>
      <div
        role='alert'
        className='flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800'
      >
        <WarningIcon className='mt-0.5 h-4 w-4 shrink-0' />
        <p ref={ref} tabIndex={-1} className='focus:outline-none'>
          {statusChangeErrorMessage(error) ?? identityLeakMessage(error)}
        </p>
      </div>
      {variables && (
        <Draft label={content.yourMessage} text={variables.publicMessage} />
      )}
      {variables?.internalNote && (
        <Draft label={content.yourNote} text={variables.internalNote} />
      )}
    </div>
  )
}
