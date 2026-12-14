import { type ReactNode, useId } from 'react'

interface AccountSectionProps {
  heading: string
  children: ReactNode
}

/** One block of the account drawer (password, access, history), named by its heading: an h3,
 * under the drawer's title (the person's name, an h2). */
export const AccountSection = ({ heading, children }: AccountSectionProps) => {
  const headingId = useId()
  return (
    <section
      aria-labelledby={headingId}
      className='flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5'
    >
      <h3 id={headingId} className='text-lg font-semibold text-slate-900'>
        {heading}
      </h3>
      {children}
    </section>
  )
}
