import { Button } from '@shared/components/ui'

import { MODERATION_CONTENT } from '../../data/moderationContent'
import { useCurationForm } from '../../hooks/useCurationForm'
import type { Moderation } from '../../hooks/useModeration'
import type { ComplaintDetail, ServedCity } from '../../services/complaintsApi'
import { CurationFields } from './CurationFields'

const { publish: content } = MODERATION_CONTENT

interface PublishFormProps {
  complaint: ComplaintDetail
  cities: readonly ServedCity[]
  isAdmin: boolean
  onCitiesStale: () => void
  publish: Moderation['publish']
}

/** Publishes an open case, with the texts written from scratch. */
export const PublishForm = ({
  isAdmin,
  publish,
  ...options
}: PublishFormProps) => {
  const curation = useCurationForm({ ...options, save: publish })

  return (
    <form
      noValidate
      onSubmit={event => void curation.submit(event)}
      className='flex flex-col gap-4'
    >
      <CurationFields
        curation={curation}
        cities={options.cities}
        informed={options.complaint.informedLocation}
        isAdmin={isAdmin}
      />
      <Button
        type='submit'
        isLoading={curation.isSaving}
        loadingText={content.submitting}
        className='self-start'
      >
        {content.submit}
      </Button>
    </form>
  )
}
