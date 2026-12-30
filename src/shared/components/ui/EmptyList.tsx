import type { ReactNode, Ref } from 'react'

interface EmptyListProps {
  children: ReactNode
  /** Where a retry that came back empty puts focus, the way it does on a list with rows. */
  ref?: Ref<HTMLParagraphElement>
}

/** What an admin list says when it has nothing to show. */
export const EmptyList = ({ children, ref }: EmptyListProps) => (
  <p
    ref={ref}
    tabIndex={-1}
    className='rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-base text-slate-600'
  >
    {children}
  </p>
)
