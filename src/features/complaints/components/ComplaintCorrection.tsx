import { type RefObject, useEffect, useRef, useState } from 'react'

import { Button, LoadError } from '@shared/components/ui'
import { isFocusLost } from '@shared/utils/isFocusLost'

import { CORRECTION_CONTENT as content } from '../data/correctionContent'
import { cityLabel } from '../data/moderationContent'
import { useComplaint } from '../hooks/useComplaint'
import { useCorrection } from '../hooks/useCorrection'
import type { ComplaintDetail } from '../services/complaintsApi'
import { ActionOutcome } from './ActionOutcome'
import { DetailList } from './DetailList'
import { CorrectionForm } from './forms/CorrectionForm'
import { ServedCitiesGate } from './ServedCitiesGate'

type Curated = NonNullable<ComplaintDetail['curatedData']>

interface Refresh {
  failed: boolean
  isRetrying: boolean
  onRetry: () => void
}

/** How the case was curated, what the last try did, and the button that opens the form. */
const CurationSummary = ({
  curated,
  outcome,
  refresh,
  openRef,
  onOpen,
}: {
  curated: Curated
  outcome: string | undefined
  refresh: Refresh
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
    {refresh.failed ? (
      <LoadError
        message={content.refreshError}
        isRetrying={refresh.isRetrying}
        onRetry={refresh.onRetry}
      />
    ) : (
      <Button
        ref={openRef}
        variant='secondary'
        onClick={onOpen}
        className='self-start'
      >
        {content.open}
      </Button>
    )}
  </>
)

/**
 * Saved, but the case did not come back: a form opened now would start from the old curation, and
 * send it back over the correction. Once a retry brings the case, the focus goes to `onBack`.
 */
const useRefreshAfterSave = (
  complaintId: string,
  isSaved: boolean,
  onBack: () => void
): Refresh => {
  const detail = useComplaint(complaintId)
  const failed = isSaved && detail.isRefetchError
  const wasFailed = useRef(false)

  useEffect(() => {
    if (failed) wasFailed.current = true
    else if (wasFailed.current) {
      wasFailed.current = false
      if (isFocusLost(null)) onBack()
    }
  })

  return {
    failed,
    isRetrying: detail.isFetching,
    onRetry: () => void detail.refetch(),
  }
}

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
  const refresh = useRefreshAfterSave(complaint.id, correction.isSuccess, () =>
    openRef.current?.focus()
  )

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
          refresh={refresh}
          openRef={openRef}
          onOpen={open}
        />
      )}
    </section>
  )
}
