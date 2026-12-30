import { type ComponentProps, useId } from 'react'

import { cn } from '@shared/utils/cn'
import { joinIds } from '@shared/utils/joinIds'

import { FieldMessages } from './FieldMessages'

interface TextAreaFieldProps extends ComponentProps<'textarea'> {
  label: string
  hint?: string
  error?: string
}

/** TextField's twin for text that runs over a line: the same label, hint and error. */
export const TextAreaField = ({
  label,
  hint,
  error,
  id,
  className,
  rows = 4,
  ...textareaProps
}: TextAreaFieldProps) => {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const hintId = `${fieldId}-hint`
  const errorId = `${fieldId}-error`

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={fieldId} className='text-sm font-medium text-slate-800'>
        {label}
      </label>
      <textarea
        id={fieldId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={joinIds(hint && hintId, error && errorId)}
        className={cn(
          'w-full rounded-lg border bg-white px-3 py-2 text-base text-slate-900',
          error ? 'border-red-600' : 'border-slate-300'
        )}
        {...textareaProps}
      />
      <FieldMessages
        hintId={hintId}
        hint={hint}
        errorId={errorId}
        error={error}
      />
    </div>
  )
}
