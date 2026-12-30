import { useEffect, useRef } from 'react'

/** What an action did. The button pressed is gone with its form, so the focus comes here. */
export const ActionOutcome = ({ message }: { message: string }) => {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return (
    <p
      ref={ref}
      tabIndex={-1}
      className='rounded-lg border border-green-200 bg-green-50 p-3 text-base text-green-900 focus:outline-none'
    >
      {message}
    </p>
  )
}
