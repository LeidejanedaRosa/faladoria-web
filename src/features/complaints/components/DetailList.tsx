import type { ReactNode } from 'react'

interface DetailListProps {
  /** A missing value leaves its row out. */
  items: readonly { label: string; value?: ReactNode }[]
}

/** Short facts about a case, side by side when they fit. */
export const DetailList = ({ items }: DetailListProps) => (
  <dl className='grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2'>
    {items
      .filter(({ value }) => value)
      .map(({ label, value }) => (
        <div key={label} className='flex flex-col gap-1'>
          <dt className='text-sm font-medium text-slate-600'>{label}</dt>
          <dd className='text-base wrap-break-word text-slate-900 lg:text-sm'>
            {value}
          </dd>
        </div>
      ))}
  </dl>
)
