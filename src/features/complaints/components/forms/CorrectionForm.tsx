import { useEffect, useState } from 'react'

import { SaveCancelActions } from '@shared/components/ui'

import { CORRECTION_CONTENT as content } from '../../data/correctionContent'
import type { useCorrection } from '../../hooks/useCorrection'
import { useCurationForm } from '../../hooks/useCurationForm'
import type { ComplaintDetail, ServedCity } from '../../services/complaintsApi'
import { curationValuesOf } from '../../utils/curationValues'
import { CurationFields } from './CurationFields'

interface CorrectionFormProps {
  complaint: ComplaintDetail & {
    curatedData: NonNullable<ComplaintDetail['curatedData']>
  }
  cities: readonly ServedCity[]
  onCitiesStale: () => void
  correction: ReturnType<typeof useCorrection>
  onUnchanged: () => void
  onCancel: () => void
}

/** The published curation, to correct: it starts as it is, and is sent back whole. */
export const CorrectionForm = ({
  correction,
  onCancel,
  ...options
}: CorrectionFormProps) => {
  // What the fields showed on opening: a reload with another admin's curation must not make an
  // untouched form look changed, and send the old one back over it.
  const [initial] = useState(() =>
    curationValuesOf(options.complaint.curatedData)
  )
  const curation = useCurationForm({ ...options, save: correction, initial })
  const { setFocus } = curation.form

  // The button that opened the form is gone: the focus starts at the first field.
  useEffect(() => setFocus('title'), [setFocus])

  return (
    <form
      noValidate
      onSubmit={event => void curation.submit(event)}
      className='flex flex-col gap-4'
    >
      <CurationFields
        curation={curation}
        cities={options.cities}
        informed={undefined}
        isAdmin
      />
      <SaveCancelActions
        isSaving={curation.isSaving}
        onCancel={onCancel}
        labels={content}
      />
    </form>
  )
}
