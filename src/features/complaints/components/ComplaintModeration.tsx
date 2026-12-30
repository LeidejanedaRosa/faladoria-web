import { type ReactNode, useEffect, useRef, useState } from 'react'

import { LoadError } from '@shared/components/ui'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import { MODERATION_CONTENT } from '../data/moderationContent'
import { useServedCities } from '../hooks/useServedCities'
import type { ComplaintDetail } from '../services/complaintsApi'
import { PublishForm } from './forms/PublishForm'
import { RejectForm } from './forms/RejectForm'

const content = MODERATION_CONTENT

interface ComplaintModerationProps {
  complaint: ComplaintDetail
  isAdmin: boolean
}

/** Where the case went: the button pressed is gone with the forms, so focus comes here. */
const Outcome = ({ message }: { message: string }) => {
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

const PublishSection = (
  props: ComplaintModerationProps & { onPublished: (message: string) => void }
) => {
  const cities = useServedCities()
  if (cities.isPending) {
    return <p className='text-base text-slate-600'>{content.loadingCities}</p>
  }
  // Only a first load that failed: a failed reload keeps its list, and the form with what was typed.
  if (!cities.data) {
    return (
      <LoadError
        message={content.citiesError}
        isRetrying={cities.isFetching}
        onRetry={() => void cities.refetch()}
      />
    )
  }
  return (
    <PublishForm
      {...props}
      cities={cities.data}
      onCitiesStale={() => void cities.refetch()}
    />
  )
}

const Section = ({
  id,
  heading,
  children,
  className,
}: {
  id: string
  heading: string
  children: ReactNode
  className?: string
}) => (
  <section aria-labelledby={id} className={className}>
    <h3 id={id} className='mb-3 text-lg font-semibold text-slate-900'>
      {heading}
    </h3>
    {children}
  </section>
)

/** A case nobody has handled yet: publish it to the manager, or turn it down. */
export const ComplaintModeration = ({
  complaint,
  isAdmin,
}: ComplaintModerationProps) => {
  const [outcome, setOutcome] = useState<string>()

  if (outcome) return <Outcome message={outcome} />
  if (complaint.status !== 'open') {
    return (
      <Outcome
        message={content.alreadyHandled(
          COMPLAINTS_CONTENT.statuses[complaint.status]
        )}
      />
    )
  }

  return (
    <div className='flex flex-col gap-8'>
      <div className='flex flex-col gap-3'>
        <p className='text-base text-slate-700'>{content.intro}</p>
        <figure className='flex flex-col gap-1 rounded-2xl bg-violet-50 px-5 py-4'>
          <figcaption className='text-sm font-medium text-slate-600'>
            {content.original}
          </figcaption>
          <blockquote className='text-base wrap-break-word whitespace-pre-line text-slate-900'>
            “{complaint.rawMessage}”
          </blockquote>
        </figure>
      </div>
      <Section id='moderation-publish' heading={content.publish.heading}>
        <PublishSection
          complaint={complaint}
          isAdmin={isAdmin}
          onPublished={setOutcome}
        />
      </Section>
      <Section
        id='moderation-reject'
        heading={content.reject.heading}
        className='border-t border-slate-200 pt-6'
      >
        <p className='mb-4 text-base text-slate-700 lg:text-sm'>
          {content.reject.explain}
        </p>
        <RejectForm complaintId={complaint.id} onRejected={setOutcome} />
      </Section>
    </div>
  )
}
