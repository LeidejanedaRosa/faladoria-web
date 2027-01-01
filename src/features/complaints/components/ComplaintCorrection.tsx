import { type RefObject, useEffect, useRef, useState } from 'react'

import { Button } from '@shared/components/ui'

import { CORRECTION_CONTENT as content } from '../data/correctionContent'
import { cityLabel } from '../data/moderationContent'
import { useCorrection } from '../hooks/useCorrection'
import type { ComplaintDetail } from '../services/complaintsApi'
import { ActionOutcome } from './ActionOutcome'
import { DetailList } from './DetailList'
import { CorrectionForm } from './forms/CorrectionForm'
import { ServedCitiesGate } from './ServedCitiesGate'

type Curated = NonNullable<ComplaintDetail['curatedData']>

/** How the case was curated, what the last try did, and the button that opens the form. */
const CurationSummary = ({
  curated,
  outcome,
  openRef,
  onOpen,
}: {
  curated: Curated
  outcome: string | undefined
  openRef: RefObject<HTMLButtonElement | null>
  onOpen: () => void
}) => (
  <>
    {outcome && <ActionOutcome message={outcome} />}
    <DetailList
      items={[
        { label: content.title, value: curated.title },
        { label: content.category, value: curated.category },
        { label: content.place, value: curated.occurrencePlace },
        { label: content.city, value: cityLabel(curated) },
      ]}
    />
    <Button
      ref={openRef}
      variant='secondary'
      onClick={onOpen}
      className='self-start'
    >
      {content.open}
    </Button>
  </>
)

/**
 * The admin's view of how the case was curated, and the way to correct it. The mutation lives
 * here, not in the form: a saved correction closes the form, and its result would go with it.
 */
export const ComplaintCorrection = ({
  complaint,
}: {
  complaint: ComplaintDetail
}) => {
  const correction = useCorrection(complaint.id)
  const [isEditing, setIsEditing] = useState(false)
  const [isUnchanged, setIsUnchanged] = useState(false)
  const openRef = useRef<HTMLButtonElement>(null)
  // A cancel takes the form away with the focus in it: the focus goes back to the button.
  const isCancelling = useRef(false)

  useEffect(() => {
    if (isEditing || !isCancelling.current) return
    isCancelling.current = false
    openRef.current?.focus()
  }, [isEditing])

  const { curatedData } = complaint
  if (!curatedData) return null
  const isOpen = isEditing && !correction.isSuccess
  const outcome = correction.isSuccess
    ? content.saved
    : isUnchanged
      ? content.unchanged
      : undefined

  const open = () => {
    correction.reset()
    setIsUnchanged(false)
    setIsEditing(true)
  }

  return (
    <section
      aria-labelledby='correction-heading'
      className='flex flex-col gap-4'
    >
      <h3
        id='correction-heading'
        className='text-lg font-semibold text-slate-900'
      >
        {content.heading}
      </h3>
      {isOpen ? (
        <ServedCitiesGate>
          {(cities, refetch) => (
            <CorrectionForm
              complaint={{ ...complaint, curatedData }}
              cities={cities}
              onCitiesStale={refetch}
              correction={correction}
              onUnchanged={() => {
                setIsUnchanged(true)
                setIsEditing(false)
              }}
              onCancel={() => {
                isCancelling.current = true
                setIsEditing(false)
              }}
            />
          )}
        </ServedCitiesGate>
      ) : (
        <CurationSummary
          curated={curatedData}
          outcome={outcome}
          openRef={openRef}
          onOpen={open}
        />
      )}
    </section>
  )
}
