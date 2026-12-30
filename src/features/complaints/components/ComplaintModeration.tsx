import type { ReactNode } from 'react'

import { LoadError } from '@shared/components/ui'

import { COMPLAINTS_CONTENT } from '../data/complaintsContent'
import { MODERATION_CONTENT } from '../data/moderationContent'
import { type Moderation, useModeration } from '../hooks/useModeration'
import { useServedCities } from '../hooks/useServedCities'
import type { ComplaintDetail } from '../services/complaintsApi'
import { ActionOutcome } from './ActionOutcome'
import { PublishForm } from './forms/PublishForm'
import { RejectForm } from './forms/RejectForm'

const content = MODERATION_CONTENT

interface ComplaintModerationProps {
  complaint: ComplaintDetail
  isAdmin: boolean
}

const PublishSection = (
  props: ComplaintModerationProps & { publish: Moderation['publish'] }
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
  // Here, and not in the forms: the case reloads as soon as it is done, which takes the forms
  // away, and a result kept in them would be lost with them.
  const { publish, reject } = useModeration(complaint.id)

  if (publish.isSuccess)
    return <ActionOutcome message={content.publish.published} />
  if (reject.isSuccess)
    return <ActionOutcome message={content.reject.rejected} />
  const isActing = publish.isPending || reject.isPending
  if (complaint.status !== 'open' && !isActing) {
    return (
      <ActionOutcome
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
          publish={publish}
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
        <RejectForm reject={reject} />
      </Section>
    </div>
  )
}
