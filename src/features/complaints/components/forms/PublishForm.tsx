import {
  Button,
  FormAlert,
  TextAreaField,
  TextField,
} from '@shared/components/ui'

import { cityLabel, MODERATION_CONTENT } from '../../data/moderationContent'
import type { Moderation } from '../../hooks/useModeration'
import { usePublishForm } from '../../hooks/usePublishForm'
import type { ComplaintDetail, ServedCity } from '../../services/complaintsApi'
import { CaseChoiceFields } from './CaseChoiceFields'

const { publish: content } = MODERATION_CONTENT

interface PublishFormProps {
  complaint: ComplaintDetail
  cities: readonly ServedCity[]
  isAdmin: boolean
  onCitiesStale: () => void
  publish: Moderation['publish']
}

/** The text the manager and the public board get, and where the case belongs. */
export const PublishForm = ({ isAdmin, ...options }: PublishFormProps) => {
  const {
    form: { register, setValue, formState },
    city,
    informedNotServed,
    categories,
    places,
    submit,
    isPublishing,
    formError,
  } = usePublishForm(options)
  const { errors } = formState
  const informed = options.complaint.informedLocation

  return (
    <form
      noValidate
      onSubmit={event => void submit(event)}
      className='flex flex-col gap-4'
    >
      <p className='rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-base text-amber-900 lg:text-sm'>
        {content.publicWarning}
      </p>
      <FormAlert message={formError} />
      <TextField
        label={content.title}
        hint={content.titleHint}
        error={errors.title?.message}
        aria-required
        autoComplete='off'
        {...register('title')}
      />
      <TextAreaField
        label={content.description}
        hint={content.descriptionHint}
        error={errors.description?.message}
        aria-required
        rows={5}
        {...register('description')}
      />
      {informedNotServed && informed && (
        <p className='text-base text-slate-700 lg:text-sm'>
          {content.informedNotServed(cityLabel(informed))}
        </p>
      )}
      <CaseChoiceFields
        register={register}
        errors={errors}
        cities={options.cities}
        city={city}
        isAdmin={isAdmin}
        onCityChange={() => setValue('occurrencePlaceId', '')}
        categories={{
          items: categories.data,
          isError: categories.isError,
          onRetry: () => void categories.refetch(),
        }}
        places={{
          items: places.data,
          isError: places.isError,
          onRetry: () => void places.refetch(),
        }}
      />
      <Button
        type='submit'
        isLoading={isPublishing}
        loadingText={content.submitting}
        className='self-start'
      >
        {content.submit}
      </Button>
    </form>
  )
}
